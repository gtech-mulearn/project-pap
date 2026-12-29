// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { PersonHero } from "@/components/sections/person/PersonHero";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { PartyTag } from "@/components/sections/places/PartyTag";
import { PartyChip as DotChip } from "@/components/ui/PartyChip";
import { PersonRow } from "@/components/ui/PersonRow";
import { partyFromApi, type PartyRef } from "@/data/parties";
import type { Lang } from "@/lib/i18n";
import { PartyChip } from "./PartyChip";

afterEach(cleanup);

const text = { name: "A", role: "Member" };
/** Every place a party is drawn: the chips, the dot and the portrait rings. */
const DRAWN: [string, (party: PartyRef, lang: Lang) => ReactElement][] = [
  ["header chip", (party, lang) => <PartyChip lang={lang} party={party} />],
  ["row chip", (party, lang) => <PartyTag lang={lang} party={party} />],
  ["dot chip", (party, lang) => <DotChip lang={lang} party={party} />],
  ["person row ring", (party, lang) => <PersonRow lang={lang} party={party} href="/a" initials="ML" label="Assembly" {...text} />],
  ["person hero ring", (party, lang) => <PersonHero lang={lang} party={party} initials="ML" eyebrow="MLA" term="2026" {...text} />],
];

const html = (element: ReactElement) => {
  const { container, unmount } = render(element);
  const result = container.innerHTML;
  unmount();
  return result;
};

describe.each(DRAWN)("a party in the %s", (_, draw) => {
  it("looks the same for every party, with its short name only", () => {
    const [first, ...others] = ["IUML", "BJP", "INC", "CPI(M)", "SDPI"].map((short) =>
      html(draw({ short: { en: short } }, "en")).replace(short, "PARTY"),
    );
    expect(first).toContain("PARTY");
    expect(first).not.toMatch(/(background|border)-color|assets\/parties/);
    for (const other of others) expect(other).toBe(first);
  });

  it.each([["en", "Independent"], ["ml", "സ്വതന്ത്ര അംഗം"]] as const)("shows IND for an independent, read out in full (%s)", (lang, label) => {
    render(draw(partyFromApi({ id: null, independent: true }), lang));
    expect(screen.getByText("IND").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText(label).className).toBe("sr-only");
    expect(screen.getByTitle(label)).toBeTruthy();
  });

  it.each([
    ["en", partyFromApi({ id: null, independent: false }), "Party not on record"],
    ["ml", partyFromApi({ id: null, independent: false }), "പാർട്ടി രേഖയിൽ ഇല്ല"],
    ["en", partyFromApi({ id: "pap-party:in/a" }), "Party name not added yet"],
    ["ml", partyFromApi({ id: "pap-party:in/a" }), "പാർട്ടിയുടെ പേര് ഇതുവരെ ചേർത്തിട്ടില്ല"],
  ] as const)("says in visible words why there is no name (%s, %#)", (lang, party, words) => {
    render(draw(party, lang));
    const text = screen.getByText(words);
    expect(text.closest(".sr-only, [aria-hidden]")).toBeNull();
    expect(screen.queryByText("IND")).toBeNull();
  });
});

describe.each(DRAWN.filter(([name]) => name.endsWith("chip")))("a long text in the %s", (_, draw) => {
  it("wraps inside a width limit instead of running past the column", () => {
    const { container } = render(draw(partyFromApi({ id: "pap-party:in/a" }), "ml"));
    const chip = container.firstElementChild!;
    expect(chip.className).toMatch(/\bmax-w-\d/);
    // Nothing in the chip may hold the text on one line or the box at one line's height.
    for (const element of [chip, ...chip.querySelectorAll("*")]) expect(element.className).not.toMatch(/whitespace-nowrap|(^| )h-\d/);
  });
});

describe("the chain's portrait ring", () => {
  it("is the same for every party", () => {
    const chain = (short: string) =>
      html(<ChainOfRepresentation label="In charge here" items={[{ avatar: "ML", party: { short: { en: short } }, label: "Assembly", name: "A", href: "/a" }]} />);
    expect(chain("IUML")).toContain("border-party-ind");
    for (const short of ["BJP", "INC", "CPI(M)", "SDPI"]) expect(chain(short)).toBe(chain("IUML"));
  });
});
