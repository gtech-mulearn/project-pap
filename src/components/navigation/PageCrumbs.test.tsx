// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageCrumbs } from "./PageCrumbs";

const router = { back: vi.fn(), push: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

afterEach(cleanup);

const crumbs = [
  { label: "Kerala", href: "/" },
  { label: "Ernakulam Lok Sabha", href: "/places/ernakulam-lok-sabha" },
  { label: "Hibi Eden" },
];

describe("PageCrumbs", () => {
  it("links each level above the page and marks the page itself", () => {
    render(<PageCrumbs lang="en" crumbs={crumbs} />);
    expect(screen.getByRole("link", { name: "Ernakulam Lok Sabha" }).getAttribute("href")).toBe("/places/ernakulam-lok-sabha");
    expect(screen.getByText("Hibi Eden").getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("navigation", { name: "Where this page sits" })).toBeTruthy();
  });

  it("goes back from the Back button", async () => {
    render(<PageCrumbs lang="en" crumbs={crumbs} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "‹ Back" }));
    expect(router.back.mock.calls.length + router.push.mock.calls.length).toBe(1);
  });
});
