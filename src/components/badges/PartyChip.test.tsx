// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { PartyTag } from "@/components/sections/places/PartyTag";
import { partyFromApi, type PartyRef } from "@/data/parties";
import type { Lang } from "@/lib/i18n";
import { PartyChip } from "./PartyChip";

afterEach(cleanup);

/** Every place a party is drawn. */
const DRAWN: [string, (party: PartyRef, lang: Lang) => ReactElement][] = [
  ["header chip", (party, lang) => <PartyChip lang={lang} party={party} />],
  ["row chip", (party, lang) => <PartyTag lang={lang} party={party} />],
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

  it.each([["en", "Independent"], ["ml", "സ്വതന്ത്ര"]] as const)("shows IND for an independent, read out in full (%s)", (lang, label) => {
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

describe.each(DRAWN)("a long text in the %s", (_, draw) => {
  it("wraps inside a width limit instead of running past the column", () => {
    const { container } = render(draw(partyFromApi({ id: "pap-party:in/a" }), "ml"));
    const chip = container.firstElementChild!;
    expect(chip.className).toMatch(/\bmax-w-\d/);
    // Nothing in the chip may hold the text on one line or the box at one line's height.
    for (const element of [chip, ...chip.querySelectorAll("*")]) expect(element.className).not.toMatch(/whitespace-nowrap|(^| )h-\d/);
  });
});
