// Liveness: fast, no database, never cached.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" });
}
