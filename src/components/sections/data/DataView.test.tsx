// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/sections/records/RecordShell", () => ({ RecordShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
const { DataView } = await import("./DataView");

afterEach(cleanup);

describe.each(["en", "ml"] as const)("DataView (%s, #138)", (lang) => {
  it("names the API's setting, and never shows or links an API address", () => {
    vi.stubEnv("PAP_API_BASE_URL", "https://secret.test/api/v1");
    const { container } = render(<DataView lang={lang} />);
    vi.unstubAllEnvs();
    expect([...container.querySelectorAll("code")].map((code) => code.textContent)).toEqual([
      'curl "$PAP_API_BASE_URL/places?limit=5"',
      'npx openapi-typescript "$PAP_API_BASE_URL/schema" -o api.d.ts',
      "$PAP_API_BASE_URL/reconcile",
      'curl "$PAP_API_BASE_URL/changes?order=newest"',
    ]);
    expect(container.innerHTML).not.toMatch(/https?:/);
  });

  it("offers no download, map shape or licence before the licence is decided (backend #77)", () => {
    const { container } = render(<DataView lang={lang} />);
    expect(container.querySelector("a[download]")).toBeNull();
    expect(container.innerHTML).not.toMatch(/download|licen[cs]e|odbl|map\/shapes|releases|ഡൗൺലോഡ്|ലൈസൻസ്/i);
  });
});
