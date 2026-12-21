/**
 * Vercel Cron endpoint to purge expired sessions from Postgres.
 * Protected by CRON_SECRET (sent automatically by Vercel Cron as Bearer token).
 */
import { sweepExpiredSessions } from "@hedge/api/embedded";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json({ error: { code: "misconfigured", message: "CRON_SECRET is not set" } }, { status: 503 });
  }
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: { code: "unauthorized", message: "unauthorized" } }, { status: 401 });
  }

  const deleted = await sweepExpiredSessions();
  return Response.json({ ok: true, deleted });
}
