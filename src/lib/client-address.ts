/**
 * The visitor's address. On Cloudflare (the Worker deployment) CF-Connecting-IP, which Cloudflare always sets itself;
 * elsewhere X-Real-IP, else the last X-Forwarded-For hop (the one our own proxy appends).
 * shortcut: behind a self-hosted proxy chain of more than one hop, read the hop that proxy adds instead.
 */
function clientAddress(request: Request): string | null {
  const real = (request.headers.get("cf-connecting-ip") ?? request.headers.get("x-real-ip"))?.trim();
  if (real) return real;
  const hops = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  return hops?.at(-1) ?? null;
}

/**
 * The headers that let the API count each visitor, not this server, against its limits: X-Pap-Client-Address, which it
 * believes only with X-Pap-Proxy-Key (PAP_READER_PROXY_KEY, server only, never logged). None when either is missing.
 */
export function clientHeaders(request: Request): Record<string, string> {
  const key = process.env.PAP_READER_PROXY_KEY;
  const address = clientAddress(request);
  return key && address ? { "X-Pap-Proxy-Key": key, "X-Pap-Client-Address": address } : {};
}
