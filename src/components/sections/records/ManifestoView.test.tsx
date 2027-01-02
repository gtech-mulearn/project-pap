// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LiveManifesto, LivePromise } from "@/lib/api";
import { ManifestoView } from "./ManifestoView";
import { PromiseView } from "./PromiseView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: () => {}, push: () => {} }) }));

// The footnote reads the signed-in reader; it is not under test here.
vi.mock("@/components/sections/places/PlaceFootnote", () => ({ PlaceFootnote: () => null }));

afterEach(cleanup);

const person = { id: "pap-person:x", slug: "hibi-eden", name: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" }, parents: [], chain: [] };
const promise = { id: "p1", title: { en: "A road", ml: "A road" }, titleLangs: ["en" as const], topic: null, status: "idle" as const, statusLabel: { en: "No official record yet", ml: "" } };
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

describe("promises not in the page's language (#249)", () => {
  const NOTE = {
    en: "The promises shown here are on record only in Malayalam. An English translation has not been added yet.",
    ml: "ഇവിടെ കാണിക്കുന്ന വാഗ്ദാനങ്ങൾ ഇംഗ്ലീഷിൽ മാത്രമാണ് രേഖയിലുള്ളത്. മലയാളം പരിഭാഷ ഇതുവരെ ചേർത്തിട്ടില്ല.",
  };
  // As the adapter gives them: the text copied into both languages, and the languages it really has.
  const row = (id: string, titleLangs: ("en" | "ml")[], text = `Text ${id}`) => ({ ...promise, id, title: { en: text, ml: text }, titleLangs });
  const show = (lang: "en" | "ml", rows: LiveManifesto["rows"]) =>
    render(<ManifestoView lang={lang} manifesto={{ ...manifesto, total: rows.length, rows }} />);

  it.each([
    ["en", "ml"],
    ["ml", "en"],
  ] as const)("says so once above the list on the %s page, and marks the text as %s", (lang, other) => {
    show(lang, [row("a", [other]), row("b", [other])]);
    expect(screen.getAllByText(NOTE[lang])).toHaveLength(1);
    expect(screen.getByText("Text a").getAttribute("lang")).toBe(other);
    expect(screen.getByText("Text a").closest("a")!.querySelectorAll("[lang]")).toHaveLength(1);
  });

  it("goes away once one promise is translated, whatever status is chosen, and still marks the others", async () => {
    const rows = [row("a", ["ml"]), { ...row("b", ["en", "ml"]), status: "done" as const }];
    show("en", rows);
    expect(screen.queryByText(NOTE.en)).toBeNull();
    expect(screen.getByText("Text a").getAttribute("lang")).toBe("ml");
    expect(screen.getByText("Text b").getAttribute("lang")).toBeNull();
    await userEvent.setup().click(screen.getAllByRole("button", { name: /No official record yet/ })[0]);
    expect(screen.queryByText("Text b")).toBeNull();
    expect(screen.queryByText(NOTE.en)).toBeNull();
  });

  it("adds nothing when every promise is translated, the list is empty or a title is missing", () => {
    for (const rows of [[row("a", ["en", "ml"])], [], [row("a", [], "Not added yet")]]) {
      const { container } = show("en", rows);
      expect(screen.queryByText(NOTE.en)).toBeNull();
      expect(container.querySelector("[lang]")).toBeNull();
      cleanup();
    }
  });

  it("marks the promise's text on its own page, without a note", () => {
    const { container } = render(<PromiseView lang="en" entry={{ ...entry, promise: row("a", ["ml"]) }} />);
    expect(container.querySelector("h1 [lang=ml] .sr-only")!.textContent).toBe("Text a");
    expect(container.querySelector("[aria-current=page]")!.getAttribute("lang")).toBe("ml");
    expect(container.querySelectorAll("[lang]")).toHaveLength(2);
    expect(screen.queryByText(NOTE.en)).toBeNull();
    cleanup();
    expect(render(<PromiseView lang="en" entry={entry} />).container.querySelector("[lang]")).toBeNull();
  });
});
