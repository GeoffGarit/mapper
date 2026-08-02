import {
  createHash,
  randomBytes,
  scrypt as nodeScrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { ThemePreference } from "@/lib/theme";
import { getDatabase } from "@/lib/database";

const scrypt = promisify(nodeScrypt);
const SESSION_COOKIE = "mapper_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export type CurrentUser = {
  id: string;
  email: string;
  username: string;
  admin: boolean;
  theme: ThemePreference;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  encodedPassword: string,
): Promise<boolean> {
  if (!/^[a-f\d]{32}:[a-f\d]{128}$/.test(encodedPassword)) {
    return false;
  }

  const [salt, storedHash] = encodedPassword.split(":");
  const candidateHash = (await scrypt(password, salt, 64)) as Buffer;
  return timingSafeEqual(candidateHash, Buffer.from(storedHash, "hex"));
}

export async function registerUser(input: {
  email: string;
  username: string;
  password: string;
}): Promise<CurrentUser | null> {
  const database = getDatabase();
  const email = input.email.trim().toLowerCase();
  const username = input.username.trim().toLowerCase();
  const existingUser = await database.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });

  if (existingUser) {
    return null;
  }

  return database.user.create({
    data: {
      email,
      username,
      passwordHash: await hashPassword(input.password),
    },
    select: { id: true, email: true, username: true, admin: true, theme: true },
  }) as Promise<CurrentUser>;
}

export async function authenticateUser(
  identifierInput: string,
  password: string,
): Promise<CurrentUser | null> {
  const database = getDatabase();
  const identifier = identifierInput.trim().toLowerCase();
  const user = await database.user.findFirst({
    where: { OR: [{ email: identifier }, { username: identifier }] },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    admin: user.admin,
    theme: user.theme,
  };
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await getDatabase().session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const session = await getDatabase().session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          username: true,
          admin: true,
          theme: true,
        },
      },
    },
  });

  if (!session || session.expiresAt <= new Date()) {
    return null;
  }

  const { user } = session;
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    admin: user.admin,
    theme: user.theme,
  };
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await getDatabase().session.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }

  cookieStore.delete(SESSION_COOKIE);
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.admin) redirect("/workspace");
  return user;
}
