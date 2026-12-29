// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/sections/records/RecordShell", () => ({ RecordShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
const { DataView } = await import("./DataView");

afterEach(cleanup);

const API = "https://api.test/api/v1";

describe.each(["en", "ml"] as const)("DataView (%s, #138)", (lang) => {
  it("links the API guide, the OpenAPI file and the change log, and gives the matching address", () => {
    const { container } = render(<DataView lang={lang} api={API} />);
    const hrefs = [...container.querySelectorAll('a[target="_blank"]')].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([
      "https://github.com/gtech-mulearn/project-pap-backend/blob/dev/API_REFERENCE.md",
      `${API}/schema`,
      `${API}/changes?order=newest`,
    ]);
    expect(screen.getByText(`${API}/reconcile`)).toBeTruthy();
  });

  it("offers no download, map shape or licence before the licence is decided (backend #77)", () => {
    const { container } = render(<DataView lang={lang} api={API} />);
    expect(container.querySelector("a[download]")).toBeNull();
    expect(container.innerHTML).not.toMatch(/download|licen[cs]e|odbl|map\/shapes|releases|ഡൗൺലോഡ്|ലൈസൻസ്/i);
  });
});
