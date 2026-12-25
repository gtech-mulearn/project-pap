import { cookies } from "next/headers";
import { apiBaseUrl } from "@/lib/api/client";
import { sameOrigin } from "@/lib/same-origin";

/**
 * The public site's only door to /api/v1/reader/ (API reference §25): /api/reader/<path> → /api/v1/reader/<path>.
 * The API sends no CORS headers there and keeps its session cookie on its own host, so the browser calls this route:
 * - the API's `pap_reader` cookie is copied into an httpOnly cookie of this site (path /api/reader) and sent back;
 * - X-Pap-Proxy-Key (PAP_READER_PROXY_KEY, server only, never logged) and X-Pap-Client-Address let the API count
 *   each reader, not this server, against its limits;
 * - writes must come from this site (Origin check); the browser's Origin is not passed on (the API refuses one that
 *   is not its own host).
 */

export const dynamic = "force-dynamic";

const COOKIE = "pap_reader";
const COOKIE_PATH = "/api/reader";
const THIRTY_DAYS = 30 * 24 * 60 * 60;
/** The reader addresses of §25; anything else is not passed on. */
const ALLOWED = /^(settings|codes|codes\/confirm|me|sign-out|messages|works\/.+\/rating)$/;

type Params = { params: Promise<{ path: string[] }> };

function answer(status: number, body: string, setCookie?: string) {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  if (setCookie) headers.append("Set-Cookie", setCookie);
  return new Response(body, { status, headers });
}

const envelope = (status: number, code: string, message: string) =>
  JSON.stringify({
    schema_version: "1.0.0",
    status,
    has_error: true,
    data: null,
    error: { code, message, details: null },
    meta: {},
    links: {},
  });

/**
 * The reader's address. On Cloudflare (the Worker deployment) CF-Connecting-IP, which Cloudflare always sets itself;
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

/** The API's Set-Cookie for `pap_reader`, rewritten for this site (a removal stays a removal). */
function siteCookie(res: Response): string | undefined {
  const raw = res.headers.getSetCookie().find((c) => c.startsWith(`${COOKIE}=`));
  if (raw === undefined) return undefined;
  const [pair, ...attrs] = raw.split(";");
  const value = pair.slice(COOKIE.length + 1).replace(/^"(.*)"$/, "$1");
  const maxAge = Number(
    attrs
      .map((a) => a.trim())
      .find((a) => /^max-age=/i.test(a))
      ?.split("=")[1] ?? THIRTY_DAYS,
  );
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const age = value === "" || maxAge <= 0 ? 0 : maxAge;
  return `${COOKIE}=${age ? value : ""}; Path=${COOKIE_PATH}; HttpOnly; SameSite=Lax${secure}; Max-Age=${age}`;
}

async function handle(request: Request, { params }: Params) {
  const segments = (await params).path;
  const path = segments.map(encodeURIComponent).join("/");
  const method = request.method;
  // A "." or ".." part would leave /reader/ once fetch resolves the URL, carrying the session and the proxy key.
  // GET messages (a reader's own list) is not offered: messages and staff replies are read only in the staff console.
  if (!ALLOWED.test(path) || segments.some((s) => s === "." || s === "..") || (path === "messages" && method !== "POST")) {
    return answer(404, envelope(404, "not_found", "Not available."));
  }
  if (method !== "GET" && method !== "HEAD" && !sameOrigin(request)) {
    return answer(403, envelope(403, "origin_not_allowed", "Use the form on our own site."));
  }

  const session = (await cookies()).get(COOKIE)?.value;
  const key = process.env.PAP_READER_PROXY_KEY;
  const address = clientAddress(request);
  const body = method === "GET" || method === "HEAD" ? undefined : await request.text();

  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}/reader/${path}`, {
      method,
      body: body || undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
      headers: {
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(session ? { Cookie: `${COOKIE}=${session}` } : {}),
        ...(key && address ? { "X-Pap-Proxy-Key": key, "X-Pap-Client-Address": address } : {}),
      },
    });
  } catch {
    return answer(502, envelope(502, "network", "The service could not be reached. Please try again."));
  }
  const text = await res.text();
  const json = text.startsWith("{")
    ? text
    : envelope(res.status, "invalid_response", `The service answered ${res.status}.`);
  return answer(res.status, json, siteCookie(res));
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
