// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LevelRows } from "./LevelRows";
import type { LevelRowsProps } from "./places.types";

afterEach(cleanup);

type Person = LevelRowsProps["people"][number];
const row = (start: Person["start"]) =>
  ({
    href: "/member/seena",
    initials: "S",
    label: { en: "Ward", ml: "വാർഡ്" },
    name: { en: "Seena", ml: "സീന" },
    role: { en: "Councillor", ml: "കൗൺസിലർ" },
    party: { status: "independent" },
    start,
  }) as Person;

describe("LevelRows: when they took office (#219)", () => {
  it.each([
    ["en", "Start date not added yet", "Awaiting independent verification"],
    ["ml", "ചുമതലയേറ്റ തീയതി ഇതുവരെ ചേർത്തിട്ടില്ല", "സ്വതന്ത്ര പരിശോധന കാത്തിരിക്കുന്നു"],
  ] as const)("says a start date is missing, and marks an unverified one (%s)", (lang, missing, mark) => {
    const { rerender } = render(<LevelRows lang={lang} people={[row({ text: null, awaiting: false, source: null })]} />);
    expect(screen.getByText(missing)).toBeTruthy();
    expect(screen.queryByText(mark)).toBeNull();

    const text = { en: "Since 21 Dec 2025", ml: "21 ഡിസം 2025 മുതൽ" };
    rerender(<LevelRows lang={lang} people={[row({ text, awaiting: true, source: "b5979d4e9629" })]} />);
    expect(screen.getByText(text[lang]).textContent).toContain(mark);
    expect(screen.queryByText(missing)).toBeNull();

    rerender(<LevelRows lang={lang} people={[row({ text, awaiting: false, source: "b5979d4e9629" })]} />);
    expect(screen.queryByText(mark)).toBeNull();
  });
});
