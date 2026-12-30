// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LiveDeclaration } from "@/lib/api";
import type { DeclarationViewProps } from "./records.types";
import { DeclarationView } from "./DeclarationView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: () => {}, push: () => {} }) }));
vi.mock("@/components/sections/places/PlaceFootnote", () => ({ PlaceFootnote: () => null }));
vi.mock("./trail", () => ({ personTrail: () => [], personLink: () => undefined }));

afterEach(cleanup);

const text = (s: string) => ({ en: s, ml: s });
const person = { name: text("Test Candidate"), chain: [], declaration: text("-") } as unknown as DeclarationViewProps["person"];
const line = { id: "c1", number: "CC 1/2020", court: null, sections: null, status: text("Pending"), courtCheck: null };
const declaration: LiveDeclaration = {
  election: null,
  personal: [],
  education: [],
  highestEducation: null,
  money: [],
  cases: [],
  declaredCaseCount: 6,
  declaredConvictionCount: 0,
  source: null,
};
const show = (over: Partial<LiveDeclaration>, lang: "en" | "ml" = "en") =>
  render(<DeclarationView lang={lang} person={person} declaration={{ ...declaration, ...over }} />);

describe("DeclarationView case totals (#100)", () => {
  it("shows the totals the form states when its list of cases is not on record", () => {
    show({});
    expect(screen.getByText(/Stated in the form: Pending cases: 6 · Convictions: 0/)).toBeTruthy();
    expect(screen.getByText("The list of these cases is not added yet.")).toBeTruthy();
    expect(screen.getByText(/A pending case is not a conviction/)).toBeTruthy();
  });

  it("shows the totals beside the list and says that they can differ", () => {
    show({ cases: [line] });
    expect(screen.getByText(/Pending cases: 6/)).toBeTruthy();
    expect(screen.getByText(/CC 1\/2020/)).toBeTruthy();
    expect(screen.getByText(/so they can differ/)).toBeTruthy();
  });

  it("states no total the form does not give", () => {
    show({ cases: [line], declaredCaseCount: null, declaredConvictionCount: null });
    expect(screen.queryByText(/Stated in the form/)).toBeNull();
    expect(screen.queryByText(/so they can differ/)).toBeNull();
  });

  it("says no pending case was declared, in Malayalam too", () => {
    show({ declaredCaseCount: 0 }, "ml");
    expect(screen.getByText(/തീർപ്പാകാത്ത കേസുകൾ: 0/)).toBeTruthy();
    expect(screen.getByText(/ക്രിമിനൽ കേസുകളൊന്നും പ്രഖ്യാപിച്ചിട്ടില്ല/)).toBeTruthy();
  });
});
