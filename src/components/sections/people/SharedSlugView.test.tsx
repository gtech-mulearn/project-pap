// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { SharedSlugPerson } from "@/lib/person/shared-slug";
import { SharedSlugView } from "./SharedSlugView";

afterEach(cleanup);

const people: SharedSlugPerson[] = [
  { id: "pap-person:seena-1", name: { en: "Seena", ml: "സീന" }, office: { en: "Member, Ward 5 · Kadamakkudy", ml: "അംഗം, വാർഡ് 5 · കടമക്കുടി" }, href: "/member/pap-person:seena-1" },
  { id: "pap-person:seena-2", name: { en: "Seena K.", ml: "സീന കെ." }, office: { en: "Member, Ward 12 · Mulavukad", ml: "അംഗം, വാർഡ് 12 · മുളവുകാട്" }, href: "/member/pap-person:seena-2" },
];

describe("SharedSlugView", () => {
  it("asks which person and links each to their own page (#42)", () => {
    render(<SharedSlugView lang="en" people={people} />);
    expect(screen.getByRole("heading", { level: 1, name: "Which person?" })).toBeTruthy();
    expect(screen.getByText("2 people in office share this name. Pick the one you mean.")).toBeTruthy();
    const links = screen.getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/member/pap-person:seena-1", "/member/pap-person:seena-2"]);
    expect(screen.getByText("Member, Ward 12 · Mulavukad")).toBeTruthy();
  });

  it("speaks Malayalam on /ml, with /ml links", () => {
    render(<SharedSlugView lang="ml" people={people} />);
    expect(screen.getByRole("heading", { level: 1, name: "ഏത് വ്യക്തി?" })).toBeTruthy();
    expect(screen.getByText("സീന കെ.")).toBeTruthy();
    expect(screen.getAllByRole("link")[0].getAttribute("href")).toBe("/ml/member/pap-person:seena-1");
  });
});
