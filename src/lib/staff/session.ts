import { apiBaseUrl } from "@/lib/api/client";

/**
 * Server side of the staff console's session (API reference §26). The browser never holds a token: the access token
 * and the refresh token both live in httpOnly, SameSite=Strict cookies on this site, scoped to the proxy path, and
 * the proxy (app/api/staff) adds `Authorization: Bearer` when it calls /staff/v1/. Calls from this server carry no
 * Origin header, which the API's sign-in check accepts (only a browser's Origin is checked against its list).
 */

export const ACCESS_COOKIE = "pap_staff_access";
export const REFRESH_COOKIE = "pap_staff_refresh";
/** When the 12-hour session ends (an ISO time, not a secret): readable by the page, for its "session ends soon" warning (D35). */
const SESSION_END_COOKIE = "pap_staff_session_end";
const COOKIE_PATH = "/api/staff";
/** The API's own refresh cookie, read from its Set-Cookie and sent back on refresh and logout. */
const API_REFRESH_COOKIE = "pap_refresh";

/** https://…/api/v1 → https://…/staff/v1 (same server). */
export function staffBaseUrl(): string {
  return `${new URL(apiBaseUrl()).origin}/staff/v1`;
}

export type Tokens = { access: string; refresh: string; accessExpiresAt: string; sessionExpiresAt: string };

type SignInData = { signed_in?: boolean; access?: string; access_expires_at?: string; session_expires_at?: string };

/** The tokens from a signed-in answer (login, login/mfa, refresh), or null when it signed nobody in. */
export function tokensFrom(res: Response, data: SignInData | null): Tokens | null {
  if (!data?.signed_in || !data.access || !data.access_expires_at || !data.session_expires_at) return null;
  const refresh = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .find((c) => c.startsWith(`${API_REFRESH_COOKIE}=`))
    ?.slice(API_REFRESH_COOKIE.length + 1);
  if (!refresh) return null;
  return { access: data.access, refresh, accessExpiresAt: data.access_expires_at, sessionExpiresAt: data.session_expires_at };
}

/** A sign-in answer without the access token, for the browser. */
export function withoutTokens<T extends object>(data: T): Omit<T, "access"> {
  return Object.fromEntries(Object.entries(data).filter(([key]) => key !== "access")) as Omit<T, "access">;
}

export const apiRefreshCookie = (refresh: string) => `${API_REFRESH_COOKIE}=${refresh}`;

/** Set-Cookie headers that store the tokens on this site. */
export function tokenCookies(tokens: Tokens): string[] {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const base = `Path=${COOKIE_PATH}; HttpOnly; SameSite=Strict${secure}`;
  return [
    `${ACCESS_COOKIE}=${tokens.access}; ${base}; Expires=${new Date(tokens.accessExpiresAt).toUTCString()}`,
    `${REFRESH_COOKIE}=${tokens.refresh}; ${base}; Expires=${new Date(tokens.sessionExpiresAt).toUTCString()}`,
    `${SESSION_END_COOKIE}=${encodeURIComponent(tokens.sessionExpiresAt)}; Path=/admin; SameSite=Strict${secure}; Expires=${new Date(tokens.sessionExpiresAt).toUTCString()}`,
  ];
}

/** Set-Cookie headers that remove both tokens. */
export function clearedCookies(): string[] {
  const base = `Path=${COOKIE_PATH}; HttpOnly; SameSite=Strict; Max-Age=0`;
  return [`${ACCESS_COOKIE}=; ${base}`, `${REFRESH_COOKIE}=; ${base}`, `${SESSION_END_COOKIE}=; Path=/admin; SameSite=Strict; Max-Age=0`];
}

/**
 * One refresh per refresh token (§9 "One refresh at a time"): the API treats a second use of a refresh cookie as a
 * stolen one and closes the session. Requests that arrive together, or a little later still carrying the old cookie,
 * share the first refresh's answer.
 * shortcut: in-memory, so it holds within one server process; a deployment with several instances needs a shared
 * store (or sticky sessions) for this.
 */
const refreshes = new Map<string, Promise<Tokens | null>>();
const KEEP_MS = 30_000;

/** `visitor`: the headers of lib/client-address, for the API's limit on refreshes. */
export function refreshTokens(refresh: string, visitor: Record<string, string>): Promise<Tokens | null> {
  let pending = refreshes.get(refresh);
  if (!pending) {
    pending = (async () => {
      const res = await fetch(`${staffBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: { Accept: "application/json", Cookie: apiRefreshCookie(refresh), ...visitor },
        cache: "no-store",
      });
      const body = (await res.json().catch(() => null)) as { data: SignInData | null } | null;
      return res.ok ? tokensFrom(res, body?.data ?? null) : null;
    })().catch(() => null);
    refreshes.set(refresh, pending);
    setTimeout(() => refreshes.delete(refresh), KEEP_MS);
  }
  return pending;
}
