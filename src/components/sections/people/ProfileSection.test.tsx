// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { LiveDeclaration } from "@/lib/api";
import { headFixture, personFixture } from "@/lib/person/person.fixture";
import { ProfileSection } from "./ProfileSection";

afterEach(cleanup);

const declaration: LiveDeclaration = {
  election: { en: "Lok Sabha 2024", ml: "ലോക്സഭ 2024" },
  personal: [],
  education: [],
  highestEducation: null,
  money: [],
  moneyOwnOnly: true,
  cases: [],
  declaredCaseCount: 2,
  declaredConvictionCount: 0,
  source: null,
};

describe("ProfileSection", () => {
  it.each([
    ["en", "Profile", ["Personal details", "Education", "Assets and liabilities", "Criminal cases"], /filed for the Lok Sabha 2024/],
    ["ml", "പ്രൊഫൈൽ", ["വ്യക്തിഗത വിവരങ്ങൾ", "വിദ്യാഭ്യാസം", "സ്വത്തും ബാധ്യതകളും", "ക്രിമിനൽ കേസുകൾ"], /ലോക്സഭ 2024-നായി/],
  ] as const)("shows the full declaration on the page, with no link to another (%s)", (lang, title, parts, filed) => {
    render(<ProfileSection lang={lang} person={personFixture} declaration={declaration} />);
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([title, ...parts]);
    expect(screen.getByText(filed)).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("says a declaration is not added yet, and draws no empty parts", () => {
    render(<ProfileSection lang="en" person={personFixture} declaration={null} />);
    expect(screen.getByText(/has not been added yet/)).toBeTruthy();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("says a declaration did not load, never that it is not added (#103)", () => {
    render(<ProfileSection lang="en" person={personFixture} declaration="failed" />);
    expect(screen.getByText(/could not be loaded/)).toBeTruthy();
    expect(screen.queryByText(/not been added yet/)).toBeNull();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("shows its heading only on a page with no tabs, where no tab says Profile", () => {
    const { rerender } = render(<ProfileSection lang="en" person={personFixture} declaration={null} />);
    expect(screen.getByText("Profile").className).toBe("sr-only");
    rerender(<ProfileSection lang="en" person={headFixture} declaration={null} />);
    expect(screen.getByText("Profile").className).toBe("");
  });
});
