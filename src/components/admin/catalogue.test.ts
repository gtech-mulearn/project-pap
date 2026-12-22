import { describe, expect, it } from "vitest";
import { CATEGORIES, addedOnOwnPage, inMenu, kindHref, ownSection, parentKindsOf } from "./catalogue";
import { CHILDREN } from "./hints";
import { minutesLeft } from "./AdminShell";
import { addRecent, readRecent } from "./RecentRecords";

describe("side menu (admin notes summary)", () => {
  it("keeps child kinds out of the menu, and each one can be added from a parent", () => {
    for (const code of ["person_link", "contest", "candidacy", "party_role", "party_position", "ward", "money_event", "affidavit_case", "council_decision"]) {
      expect(inMenu(code)).toBe(false);
      expect(parentKindsOf(code).length).toBeGreaterThan(0);
    }
    expect(parentKindsOf("party_role")).toEqual(["party"]);
  });

  it("lists every kind in a group, so none falls under Other", () => {
    const grouped = new Set(CATEGORIES.flatMap((c) => c.kinds));
    for (const children of Object.values(CHILDREN)) for (const c of children) expect(grouped.has(c.kind)).toBe(true);
  });

  it("offers Add only on pages the notes allow", () => {
    expect(addedOnOwnPage("person")).toBe(true);
    expect(addedOnOwnPage("post")).toBe(true);
    for (const code of ["office_term", "promise", "affidavit", "council_meeting", "source_record", "contest"]) expect(addedOnOwnPage(code)).toBe(false);
  });

  it("sends Person to the People page", () => {
    expect(kindHref("person")).toBe("/admin/people");
    expect(kindHref("post")).toBe("/admin?kind=post");
  });
});

describe("recently opened", () => {
  it("keeps the newest first, each record once, at most 10", () => {
    let list = readRecent(null);
    for (let i = 0; i < 12; i++) list = addRecent(list, { id: `r${i}`, label: `R${i}` });
    list = addRecent(list, { id: "r5", label: "R5" });
    expect(list).toHaveLength(10);
    expect(list[0].id).toBe("r5");
    expect(list.filter((r) => r.id === "r5")).toHaveLength(1);
  });

  it("ignores broken stored data", () => {
    expect(readRecent("not json")).toEqual([]);
    expect(readRecent('[{"id":1}]')).toEqual([]);
  });
});

describe("record page sections", () => {
  it("changes a record's own sections in place, and only lists records that link back to it", () => {
    expect(ownSection("party", "party_role", "party_id")).toBe(true);
    expect(ownSection("person", "office_term", "person_id")).toBe(true);
    // A front's House terms name it as the ruling front: they are changed on the House term's page.
    expect(ownSection("front", "legislature_term", "ruling_front_id")).toBe(false);
    // The same kind linked by another field is not the record's own.
    expect(ownSection("party", "office_term", "party_id")).toBe(false);
  });
});

describe("minutesLeft", () => {
  const end = "2026-12-22T12:00:00+00:00";
  const cookie = `other=1; pap_staff_session_end=${encodeURIComponent(end)}`;
  it("counts whole minutes up to the session's end, never below 0", () => {
    expect(minutesLeft(cookie, Date.parse("2026-12-22T11:50:30Z"))).toBe(10);
    expect(minutesLeft(cookie, Date.parse("2026-12-22T12:05:00Z"))).toBe(0);
  });
  it("is null with no session cookie", () => {
    expect(minutesLeft("other=1", Date.now())).toBeNull();
  });
});
