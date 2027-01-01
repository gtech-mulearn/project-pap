// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Avatar } from "./Avatar";
import { InCharge } from "./InCharge";
import { PersonRow } from "./PersonRow";
import type { InChargeProps, PersonRowProps } from "./places.types";

afterEach(cleanup);

const same = (text: string) => ({ en: text, ml: text });

describe("people without a photo on the place, search and browse pages (#237)", () => {
  it.each(["en", "ml"] as const)("a row shows the person's initials, not the office code, and is read out with the name once (%s)", (lang) => {
    const person = {
      href: "/member/x",
      initials: "WA",
      name: { en: "K. K. Satheesan", ml: "കെ. കെ. സതീശൻ" },
      role: same("Ward 5"),
      label: same("Ward"),
      party: { status: "independent" },
    } as PersonRowProps["person"];
    render(<PersonRow lang={lang} person={person} />);
    expect(screen.getByText("KS").closest("[aria-hidden=true]")).toBeTruthy();
    expect(screen.queryByText("WA")).toBeNull();
    expect(screen.getAllByText(person.name[lang])).toHaveLength(1);
  });

  it("shows a person icon without a name", () => {
    const { container } = render(<Avatar text="WC" name="" />);
    expect(container.textContent).toBe("");
    expect(container.querySelector("svg")).toBeTruthy();
  });

  it("in the chain, people have initials, a count stays, and an office with nobody on record has the icon", () => {
    const rungs: InChargeProps["rungs"] = [
      { avatar: "MP", photo: null, label: same("Lok Sabha"), name: same("Hibi Eden") },
      { avatar: "ML", label: same("Assembly"), name: same("Not added yet") },
      { avatar: "42", label: same("Wards"), name: same("42 councillors") },
    ];
    render(<InCharge lang="en" rungs={rungs} />);
    const avatars = screen.getAllByRole("listitem").map((rung) => rung.querySelector("[aria-hidden=true]")!);
    expect(avatars.map((avatar) => avatar.textContent)).toEqual(["HE", "", "42"]);
    expect(avatars[1].querySelector("svg")).toBeTruthy();
  });

  it("marks a Malayalam name on an English page for screen readers (#234)", () => {
    const person = { href: "/member/x", initials: "WA", name: same("സീന"), role: same("Ward 5"), label: same("Ward"), party: { status: "independent" } } as PersonRowProps["person"];
    render(<PersonRow lang="en" person={person} />);
    expect(screen.getByText("സീന").getAttribute("lang")).toBe("ml");
  });
});
