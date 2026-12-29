// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MyMessages } from "./MyMessages";

vi.mock("@/lib/reader", async (original) => ({
  ...(await original<typeof import("@/lib/reader")>()),
  reader: async () => ({ signed_in: true, email: "reader@example.org" }),
  readerPage: async () => ({
    data: ["/mla/x?tab=1", "/ml/mla/y"].map((page_path, i) => ({
      reference: `R-${i}`,
      type: "message",
      state: "open",
      issue_kind: null,
      record_id: null,
      page_path,
      text: "Hello",
      sent_at: "2026-12-28T00:00:00Z",
      replies: [],
    })),
    total: 2,
  }),
}));

afterEach(cleanup);

it.each([
  ["ml", ["/ml/mla/x?tab=1", "/ml/mla/y"]],
  ["en", ["/mla/x?tab=1", "/mla/y"]],
] as const)("links each message's page in the reader's language, %s (#140)", async (lang, expected) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MyMessages lang={lang} />
    </QueryClientProvider>,
  );
  const links = await screen.findAllByRole("link");
  expect(links.map((a) => a.getAttribute("href"))).toEqual(expected);
});
