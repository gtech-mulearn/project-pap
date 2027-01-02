// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { SearchRecord } from "@/data/search";
import { SearchResultsView } from "./SearchResultsView";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/components/search", async (original) => ({ ...(await original<object>()), SearchBox: () => null }));
vi.mock("@/components/reader", () => ({ ReaderLinks: () => null }));

afterEach(cleanup);

const same = (text: string) => ({ en: text, ml: text });
const source: SearchRecord = { kind: "source", id: "s", href: "/source/s", icon: "doc", label: same("Source record"), title: same("Form 20"), caption: same("Form 20"), keywords: [] };
const person: SearchRecord = { kind: "person", id: "p", href: "/mla/p", initials: "ML", party: { status: "independent" } as never, label: same("MLA"), title: same("Uma Thomas"), caption: same("MLA"), keywords: [] };
const none = { person: 0, place: 0, party: 0, promise: 0, project: 0, source: 0 };

it.each([
  ["en", [person, source], { ...none, person: 9, source: 1 }, "10 results: 9 people, 1 source record"],
  ["ml", [person, source], { ...none, person: 9, source: 1 }, "10 ഫലങ്ങൾ: 9 ആളുകൾ, 1 ഉറവിട രേഖ"],
  ["en", [person], { ...none, person: 1 }, "1 result: 1 person"],
  ["en", [], none, "No results"],
] as const)("says how many results there are in words (%s, #237)", (lang, results, counts, text) => {
  render(<SearchResultsView lang={lang} query="x" results={[...results]} counts={counts} tooShort={false} />);
  expect(screen.getByText(text)).toBeTruthy();
});
