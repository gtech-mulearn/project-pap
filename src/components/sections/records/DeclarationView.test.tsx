// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LiveDeclaration } from "@/lib/api";
import type { DeclarationViewProps } from "./records.types";
import { DeclarationView } from "./DeclarationView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: () => {}, push: () => {} }) }));
vi.mock("@/components/sections/places/PlaceFootnote", () => ({ PlaceFootnote: () => null }));
vi.mock("./trail", () => ({ personTrail: () => [], personLink: () => ({ label: "Test Candidate ›", href: "/" }) }));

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
  moneyOwnOnly: true,
  cases: [],
  declaredCaseCount: 6,
  declaredConvictionCount: 0,
  source: null,
};
const show = (over: Partial<LiveDeclaration>, lang: "en" | "ml" = "en") =>
  render(<DeclarationView lang={lang} person={person} declaration={{ ...declaration, ...over }} />);

describe("DeclarationView money note (#117)", () => {
  it("says the figures are the candidate's own when every line is, in Malayalam too", () => {
    show({});
    expect(screen.getByText("Candidate's own only, as declared.")).toBeTruthy();
    expect(screen.queryByText(/spouse/)).toBeNull();
    cleanup();
    show({}, "ml");
    expect(screen.getByText("സ്ഥാനാർഥിയുടേത് മാത്രം, പ്രഖ്യാപിച്ചതുപോലെ.")).toBeTruthy();
  });

  it("does not call them the candidate's own when a line is someone else's", () => {
    show({ moneyOwnOnly: false });
    expect(screen.getByText("As declared")).toBeTruthy();
    expect(screen.queryByText(/own only/)).toBeNull();
  });
});

describe("DeclarationView case totals (#100)", () => {
  it("shows the totals the form states when its list of cases is not on record", () => {
    show({});
    expect(screen.getByText(/Stated in the form: Pending cases: 6 · Convictions: 0/)).toBeTruthy();
    expect(screen.getByText("No list of cases is on record.")).toBeTruthy();
    expect(screen.queryByText(/not added yet|No pending criminal case/)).toBeNull();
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
    expect(screen.getByText("No total number of cases is on record.")).toBeTruthy();
    expect(screen.getByText(/CC 1\/2020/)).toBeTruthy();
  });

  it("says no pending case was declared, in Malayalam too", () => {
    show({ declaredCaseCount: 0 }, "ml");
    expect(screen.getByText(/തീർപ്പാകാത്ത കേസുകൾ: 0/)).toBeTruthy();
    expect(screen.getByText(/ക്രിമിനൽ കേസുകളൊന്നും പ്രഖ്യാപിച്ചിട്ടില്ല/)).toBeTruthy();
  });
});

describe("DeclarationView missing parts (#132)", () => {
  const source = { id: "abc123def456", kind: text("Affidavit form 26"), title: text("Form 26"), issuer: text("ECI") } as unknown as LiveDeclaration["source"];

  it("shows one message and no sections when no form is on record", () => {
    render(<DeclarationView lang="en" person={{ ...person, declaration: text("Not added.") }} declaration={null} />);
    expect(screen.getByText("Not added.")).toBeTruthy();
    expect(screen.queryAllByRole("heading", { level: 2 })).toEqual([]);
  });

  it("links the form when its list of cases is not on record", () => {
    show({ source });
    expect(screen.getByRole("link", { name: "Candidate affidavit" }).getAttribute("href")).toBe("/source/abc123def456");
    cleanup();
    show({ source, cases: [line] });
    expect(screen.queryByRole("link", { name: "Candidate affidavit" })).toBeNull();
  });

  it("does not call a missing list of convictions no cases", () => {
    show({ declaredCaseCount: 0, declaredConvictionCount: 3 });
    expect(screen.getByText("No list of cases is on record.")).toBeTruthy();
    expect(screen.queryByText(/No pending criminal case/)).toBeNull();
  });

  it("shows no 0 and no \"no cases\" when neither a total nor a list is on record", () => {
    show({ declaredCaseCount: null, declaredConvictionCount: null });
    expect(screen.getByText("No total number of cases is on record.")).toBeTruthy();
    expect(screen.getByText("No list of cases is on record.")).toBeTruthy();
    expect(screen.queryByText(/No pending criminal case|: 0/)).toBeNull();
  });

  it("says the same in Malayalam, with the Malayalam address of the form", () => {
    show({ source }, "ml");
    expect(screen.getByText("കേസുകളുടെ പട്ടിക രേഖയിലില്ല.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "സ്ഥാനാർഥിയുടെ സത്യവാങ്മൂലം" }).getAttribute("href")).toBe("/ml/source/abc123def456");
    cleanup();
    show({ cases: [line], declaredCaseCount: null, declaredConvictionCount: null }, "ml");
    expect(screen.getByText("കേസുകളുടെ ആകെ എണ്ണം രേഖയിലില്ല.")).toBeTruthy();
  });
});
