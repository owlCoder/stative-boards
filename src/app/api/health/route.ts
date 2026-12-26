import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/infrastructure/db/client";

export const dynamic = "force-dynamic";

/** For container health checks and monitoring. */
export async function GET() {
  let database: "ok" | "down" = "ok";
  try {
    await db.execute(sql`select 1`);
  } catch {
    database = "down";
  }
  return NextResponse.json(
    { service: "stative-boards", status: database === "ok" ? "operational" : "degraded", database },
    { status: database === "ok" ? 200 : 503 },
  );
}
