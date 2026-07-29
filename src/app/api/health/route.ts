import { getDatabase } from "@/lib/database";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const databaseClient = getDatabase();
    const [database] = await databaseClient.$queryRaw<
      { database: string; postgresVersion: string }[]
    >`
      SELECT
        current_database() AS database,
        current_setting('server_version') AS "postgresVersion"
    `;

    return Response.json({
      status: "ok",
      database,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database health check failed", error);

    return Response.json(
      {
        status: "error",
        message: "Database is unavailable",
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
