// Health-check endpoint used by Docker's HEALTHCHECK (and later by any host's
// load balancer). Returns 200 when the server is up.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" });
}
