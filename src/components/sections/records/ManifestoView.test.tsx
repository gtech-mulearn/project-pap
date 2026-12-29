// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LiveManifesto, LivePromise } from "@/lib/api";
import { ManifestoView } from "./ManifestoView";
import { PromiseView } from "./PromiseView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: () => {}, push: () => {} }) }));

// The footnote reads the signed-in reader; it is not under test here.
vi.mock("@/components/sections/places/PlaceFootnote", () => ({ PlaceFootnote: () => null }));

afterEach(cleanup);

const person = { id: "pap-person:x", slug: "hibi-eden", name: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" }, parents: [], chain: [] };
const promise = { id: "p1", title: { en: "A road", ml: "A road" }, topic: null, status: "idle" as const, statusLabel: { en: "No official record yet", ml: "" } };
const manifesto: LiveManifesto = {
  person,
  total: 1,
  counts: [{ status: "idle", label: promise.statusLabel, count: 1 }],
  rows: [promise],
};
const entry: LivePromise = { person, promise, sources: [] };
const inc = { en: "INC", ml: "INC" };

describe("a government statement on the promise page (#133)", () => {
  const statement = { id: "g1", text: { en: "97% of promises are done", ml: "97% വാഗ്ദാനങ്ങളും പൂർത്തിയായി" }, by: { en: "Government of Kerala", ml: "കേരള സർക്കാർ" }, on: "2026-05-20", source: null };

  it.each([
    ["en", "What the government says", "Government of Kerala · 2026-05-20"],
    ["ml", "സർക്കാർ പറയുന്നത്", "കേരള സർക്കാർ · 2026-05-20"],
  ] as const)("shows it in its own box and leaves the status alone (%s)", (lang, heading, by) => {
    render(<PromiseView lang={lang} entry={{ ...entry, promise: { ...promise, statusLabel: { en: "No official record yet", ml: "ഔദ്യോഗിക രേഖയില്ല" } }, statements: [statement] }} />);
    const box = screen.getByText(statement.text[lang]).closest("li")!;
    expect(box.textContent).toContain(by);
    expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
    const status = screen.getAllByText(lang === "en" ? "No official record yet" : "ഔദ്യോഗിക രേഖയില്ല");
    expect(status.every((el) => !box.contains(el))).toBe(true);
  });

  it("has no box without one", () => {
    render(<PromiseView lang="en" entry={{ ...entry, statements: [] }} />);
    expect(screen.queryByRole("heading", { name: "What the government says" })).toBeNull();
  });
});

describe("whose manifesto the record pages show (#38)", () => {
  it("says so above the count on the manifesto page, and nothing for the person's own", () => {
    const { rerender } = render(<ManifestoView lang="en" manifesto={{ ...manifesto, front: inc }} />);
    expect(screen.getByText("Stood on the INC manifesto")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "1 promises for Hibi Eden" })).toBeTruthy();
    rerender(<ManifestoView lang="en" manifesto={manifesto} />);
    expect(screen.queryByText(/Stood on the/)).toBeNull();
  });

  it("names the party under the title when a party's manifesto has no title", () => {
    const { rerender } = render(<ManifestoView lang="en" manifesto={{ ...manifesto, front: inc }} />);
    expect(screen.getByText("Promises in the INC manifesto")).toBeTruthy();
    expect(screen.queryByText("Promises made by Hibi Eden")).toBeNull();
    rerender(<ManifestoView lang="ml" manifesto={{ ...manifesto, front: inc }} />);
    expect(screen.getByText("INC പ്രകടനപത്രികയിലെ വാഗ്ദാനങ്ങൾ")).toBeTruthy();
  });

  it("keeps the person's name under the title when their own manifesto has no title", () => {
    render(<ManifestoView lang="en" manifesto={manifesto} />);
    expect(screen.getByText("Promises made by Hibi Eden")).toBeTruthy();
    expect(screen.queryByText(/^Promises in the/)).toBeNull();
  });

  it("says so on the promise page, and nothing for the person's own", () => {
    const { rerender } = render(<PromiseView lang="en" entry={{ ...entry, front: inc }} />);
    expect(screen.getByText("Stood on the INC manifesto")).toBeTruthy();
    rerender(<PromiseView lang="en" entry={entry} />);
    expect(screen.queryByText(/Stood on the/)).toBeNull();
  });
});
