import { getDatabase } from "@/lib/database";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email")?.trim().toLowerCase() || null;
  const username = searchParams.get("username")?.trim().toLowerCase() || null;

  if (!email && !username) {
    return Response.json({ error: "Missing email or username" }, { status: 400 });
  }

  try {
    const database = getDatabase();
    const [emailUser, usernameUser] = await Promise.all([
      email ? database.user.findUnique({ where: { email }, select: { id: true } }) : null,
      username ? database.user.findUnique({ where: { username }, select: { id: true } }) : null,
    ]);

    return Response.json({
      emailAvailable: email === null ? null : emailUser === null,
      usernameAvailable: username === null ? null : usernameUser === null,
    });
  } catch {
    return Response.json({ error: "Availability check unavailable" }, { status: 503 });
  }
}
