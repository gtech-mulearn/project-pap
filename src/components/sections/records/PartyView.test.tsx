// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PartyPage } from "@/lib/party/page";
import { PartyView } from "./PartyView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: () => {}, push: () => {} }) }));

// The footnote reads the signed-in reader; it is not under test here.
vi.mock("@/components/sections/places/PlaceFootnote", () => ({ PlaceFootnote: () => null }));

afterEach(cleanup);

const link = (short: string, from: string | null, to: string | null) => ({ slug: null, short, name: { en: short }, from, to, current: !to, awaiting: false });
const page = (kind: PartyPage["kind"]): PartyPage => ({
  id: "pap-party:x",
  slug: "x",
  kind,
  name: { en: "X" },
  short: "X",
  nameAwaiting: false,
  links: [link("OPEN", "2025-12-13", null), link("ENDED", "2009-01-01", "2018-06-30"), link("UNDATED", null, null)],
  seats: [],
  people: [],
  manifestos: [],
});

describe("front membership dates (#251)", () => {
  // The date is the source's, not the day a party joined: the same words on every party and front page.
  it.each([
    ["party", "en", ["Now · On record from 13 Dec 2025", "Earlier · On record from 1 Jan 2009 to 30 Jun 2018", "Now"]],
    ["front", "en", ["Now · On record from 13 Dec 2025", "Earlier · On record from 1 Jan 2009 to 30 Jun 2018", "Now"]],
    ["party", "ml", [/^ഇപ്പോൾ · .*2025.* മുതൽ രേഖയിൽ$/, /^മുമ്പ് · .*2009.* മുതൽ .*2018.* വരെ രേഖയിൽ$/, /^ഇപ്പോൾ$/]],
    ["front", "ml", [/^ഇപ്പോൾ · .*2025.* മുതൽ രേഖയിൽ$/, /^മുമ്പ് · .*2009.* മുതൽ .*2018.* വരെ രേഖയിൽ$/, /^ഇപ്പോൾ$/]],
  ] as const)("says from when a %s's membership is on record, never since (%s)", (kind, lang, expected) => {
    const { container } = render(<PartyView lang={lang} party={page(kind)} />);
    ["OPEN", "ENDED", "UNDATED"].forEach((short, i) => {
      const when = screen.getByText(short).closest("li")!.lastElementChild!.textContent;
      expect(when).toMatch(typeof expected[i] === "string" ? new RegExp(`^${expected[i]}$`) : expected[i]);
    });
    expect(container.textContent).not.toMatch(/since/i);
  });
});
