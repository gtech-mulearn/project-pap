import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined) }) }));

const { GET, POST } = await import("./route");

const api = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const sent = (call: number) => new Headers(api.mock.calls[call][1].headers);
const context = (path: string) => ({ params: Promise.resolve({ path: path.split("/") }) });
const signIn = (headers: Record<string, string>) =>
  POST(new Request("https://pap.example/api/staff/auth/login", { method: "POST", body: "{}", headers: { origin: "https://pap.example", host: "pap.example", ...headers } }), context("auth/login"));

beforeEach(() => {
  api.mockImplementation(async () => Response.json({ data: {} }));
  vi.stubGlobal("fetch", api);
  vi.stubEnv("PAP_READER_PROXY_KEY", "shared-key");
});
afterEach(() => {
  jar.clear();
  api.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("the visitor's address on staff calls (#108)", () => {
  it("goes with a sign-in, with the shared key, and is each person's own", async () => {
    await signIn({ "cf-connecting-ip": "203.0.113.1" });
    await signIn({ "cf-connecting-ip": "203.0.113.2" });
    expect([sent(0), sent(1)].map((h) => h.get("x-pap-client-address"))).toEqual(["203.0.113.1", "203.0.113.2"]);
    expect(sent(0).get("x-pap-proxy-key")).toBe("shared-key");
  });

  it("is the address our own proxy saw, not one the browser sent", async () => {
    await signIn({ "x-forwarded-for": "10.0.0.1, 203.0.113.3", "x-pap-client-address": "10.0.0.2" });
    expect(sent(0).get("x-pap-client-address")).toBe("203.0.113.3");
  });

  it("goes with a session refresh and the call after it", async () => {
    jar.set("pap_staff_refresh", "old");
    await GET(new Request("https://pap.example/api/staff/me", { headers: { "cf-connecting-ip": "203.0.113.4" } }), context("me"));
    expect(api.mock.calls.map(([url]) => new URL(url).pathname)).toEqual(["/staff/v1/auth/refresh", "/staff/v1/me"]);
    for (const call of [0, 1]) {
      expect(sent(call).get("x-pap-client-address")).toBe("203.0.113.4");
      expect(sent(call).get("x-pap-proxy-key")).toBe("shared-key");
    }
  });

  it("sends neither header without the key", async () => {
    vi.stubEnv("PAP_READER_PROXY_KEY", "");
    await signIn({ "cf-connecting-ip": "203.0.113.1" });
    expect(sent(0).has("x-pap-client-address")).toBe(false);
    expect(sent(0).has("x-pap-proxy-key")).toBe(false);
  });
});
