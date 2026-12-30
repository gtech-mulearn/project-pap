import { afterEach, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllEnvs());

/** The image rule of the policy built with this PAP_MEDIA_URL. */
async function imageRule(mediaUrl: string) {
  vi.stubEnv("PAP_MEDIA_URL", mediaUrl);
  vi.resetModules();
  const { SECURITY_HEADERS } = await import("./security-headers");
  const policy = SECURITY_HEADERS.find(({ key }) => key === "Content-Security-Policy")?.value;
  return policy?.split("; ").find((rule) => rule.startsWith("img-src"));
}

it("allows images only from the site and the media server", async () => {
  expect(await imageRule("https://media.example/photos/")).toBe("img-src 'self' https://media.example");
  expect(await imageRule("")).toBe("img-src 'self' https://pap-media.devwithpranav.in");
});

it("refuses a media address that is not a web address", async () => {
  await expect(imageRule("media.example")).rejects.toThrow("Invalid URL");
});
