import { describe, expect, it } from "vitest";
import { personMeta } from "./meta";
import { personFixture } from "./person.fixture";
import * as fixtures from "./person.fixture";

const other = { ...personFixture, slug: "someone-else", name: { en: "Someone Else" }, photo: "https://media.example/1.webp" };

describe("personMeta (#121)", () => {
  it("describes each person by their own facts, in both languages", () => {
    expect(personMeta("en", personFixture).description).toBe(
      "V.E Abdul Gafoor · MLA · Kalamassery · Since 5 May 2026 · Promises, projects and funds, with sources",
    );
    expect(personMeta("en", other).description).not.toBe(personMeta("en", personFixture).description);
    expect(personMeta("ml", personFixture).description).toContain("വി. ഇ. അബ്ദുൽ ഗഫൂർ · എം.എൽ.എ");
  });

  it("leaves out a date nobody has checked, and never names the party", () => {
    const { description } = personMeta("en", { ...personFixture, awaiting: { name: false, party: false, term: true } });
    expect(description).not.toContain("2026");
    expect(description).not.toContain("IUML");
  });

  it("gives a shared link the person's portrait, or the site's picture", () => {
    expect(personMeta("en", other)).toMatchObject({ openGraph: { title: "Someone Else", images: [{ url: other.photo }] }, twitter: { card: "summary" } });
    expect(personMeta("en", personFixture).openGraph?.images).toMatchObject([{ url: expect.stringMatching(/^https:.*\/assets\/share-card\.png$/) }]);
  });

  it("names the tab, and a ward member's local body", () => {
    expect(personMeta("ml", personFixture, "/funds", "person.tab_funds").title).toBe("ഫണ്ട് · വി. ഇ. അബ്ദുൽ ഗഫൂർ · കേരള പൊതുരേഖകൾ");
    expect(personMeta("en", fixtures.councillorFixture).description).toContain(fixtures.councillorFixture.seat.name.en);
  });
});
