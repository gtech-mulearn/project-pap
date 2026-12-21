import { cookies } from "next/headers";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  apiRefreshCookie,
  clearedCookies,
  refreshTokens,
  staffBaseUrl,
  tokenCookies,
  tokensFrom,
  withoutTokens,
  type Tokens,
} from "@/lib/staff/session";

/**
 * The staff console's only door to /staff/v1/ (API reference Part 3): /api/staff/<path> → /staff/v1/<path>, with the
 * access token from this site's httpOnly cookie as `Authorization: Bearer`. The browser never sees a token:
 * - auth/login and auth/login/mfa: the tokens go into cookies and the access token is removed from the answer;
 * - an expired access token is refreshed here once (shared between parallel requests) and the call retried;
 * - auth/logout closes the API session and clears the cookies, whatever the API answers.
 * Writes must come from this site (Origin check) on top of SameSite=Strict cookies.
 */

export const dynamic = "force-dynamic";

const SIGN_IN_PATHS = new Set(["auth/login", "auth/login/mfa"]);
/** Refresh is done by this proxy only. */
const BLOCKED_PATHS = new Set(["auth/refresh"]);

type Params = { params: Promise<{ path: string[] }> };

function envelope(status: number, code: string, message: string) {
  return { schema_version: "1.0.0", status, has_error: true, data: null, error: { code, message, details: null }, meta: {}, links: {} };
}

function answer(status: number, body: unknown, setCookies: string[] = []) {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
  for (const c of setCookies) headers.append("Set-Cookie", c);
  return new Response(JSON.stringify(body), { status, headers });
}

/** A write from another site is refused even before the SameSite cookies would be. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return URL.canParse(origin) && new URL(origin).host === host;
}

async function handle(request: Request, { params }: Params) {
  const path = (await params).path.map(encodeURIComponent).join("/");
  const method = request.method;
  if (BLOCKED_PATHS.has(path)) return answer(404, envelope(404, "not_found", "Not available."));
  if (method !== "GET" && method !== "HEAD" && !sameOrigin(request)) {
    return answer(403, envelope(403, "origin_not_allowed", "Use the staff console on this site."));
  }

  const jar = await cookies();
  let access = jar.get(ACCESS_COOKIE)?.value ?? null;
  const refresh = jar.get(REFRESH_COOKIE)?.value ?? null;
  const url = `${staffBaseUrl()}/${path}${new URL(request.url).search}`;
  // The body is read once and resent on the retry (JSON, or a file upload as it came).
  const body = method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer();
  const contentType = request.headers.get("content-type");

  const call = (token: string | null, extra: Record<string, string> = {}) =>
    fetch(url, {
      method,
      body,
      cache: "no-store",
      // Data sheet uploads can be slow; past this the console shows "could not be reached" and can retry.
      signal: AbortSignal.timeout(60_000),
      headers: {
        Accept: "application/json",
        ...(contentType ? { "Content-Type": contentType } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extra,
      },
    });

  try {
    if (path === "auth/logout") {
      await call(access, refresh ? { Cookie: apiRefreshCookie(refresh) } : {}).catch(() => null);
      return answer(200, { schema_version: "1.0.0", status: 200, has_error: false, data: { signed_out: true }, error: null, meta: {}, links: {} }, clearedCookies());
    }

    if (SIGN_IN_PATHS.has(path)) {
      const res = await call(null);
      const json = await res.json();
      const tokens = tokensFrom(res, json?.data ?? null);
      if (tokens) json.data = withoutTokens(json.data);
      return answer(res.status, json, tokens ? tokenCookies(tokens) : []);
    }

    // No access token left (it expired) but a session: refresh before the call.
    let renewed: Tokens | null = null;
    if (!access && refresh) {
      renewed = await refreshTokens(refresh);
      access = renewed?.access ?? null;
    }
    let res = await call(access);
    if (res.status === 401 && refresh && !renewed) {
      const code = ((await res.clone().json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code;
      if (code === "token_invalid") {
        renewed = await refreshTokens(refresh);
        if (renewed) res = await call(renewed.access);
      }
    }
    // A file (CSV export, a stored document) goes through as it came, with the API's own safety headers.
    if (res.ok && !(res.headers.get("content-type") ?? "").includes("json")) {
      const headers = new Headers({ "Cache-Control": "no-store" });
      for (const h of ["content-type", "content-disposition", "content-length", "x-content-type-options", "content-security-policy"]) {
        const v = res.headers.get(h);
        if (v) headers.set(h, v);
      }
      for (const c of renewed ? tokenCookies(renewed) : []) headers.append("Set-Cookie", c);
      return new Response(res.body, { status: res.status, headers });
    }
    const json = await res.json().catch(() => envelope(res.status, "invalid_response", `The staff API answered ${res.status} without JSON.`));
    // A session that could not be renewed is over: drop the cookies so the console shows sign-in.
    const ended = res.status === 401 && !renewed && !!refresh;
    return answer(res.status, json, renewed ? tokenCookies(renewed) : ended ? clearedCookies() : []);
  } catch {
    return answer(502, envelope(502, "network", "The staff API could not be reached."));
  }
}

export { handle as GET, handle as POST, handle as PATCH, handle as PUT, handle as DELETE };
