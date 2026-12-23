import { describe, expect, it } from "vitest";
import type { PersonListItem } from "@/lib/api/types";
import { sharedSlugPeople } from "./shared-slug";

const BODY_A = "ocd-division/country:in/state:kl/lsgi:g070801";
const BODY_B = "ocd-division/country:in/state:kl/lsgi:g070802";

/** A GET /people?level= row (only the fields sharedSlugPeople reads matter). */
const row = (id: string, slug: string, name: string, level: string, role: string, place: PersonListItem["place"]): PersonListItem =>
  ({ level, role, place, party: null, portfolio: null, start_on: null, end_on: null, is_current: true, term: null, person: { id, slug, name: { en: name, ml: name } } }) as PersonListItem;
const ward = (body: string, n: number): PersonListItem["place"] =>
  ({ id: `${body}/delimitation:2025/ward:${n}`, name: null, number: n, type: "ward" }) as PersonListItem["place"];

// Fixture: two ward members the API both slugs "seena", and one person with a slug of their own.
const rows = [
  row("pap-person:seena-1", "seena", "Seena", "ward_member", "ward_member", ward(BODY_A, 5)),
  row("pap-person:seena-2", "seena", "Seena K.", "ward_member", "ward_member", ward(BODY_B, 12)),
  row("pap-person:seena-1", "seena", "Seena", "ward_member", "ward_member", ward(BODY_A, 5)), // the same person twice
  row("pap-person:anil", "anil", "Anil", "ward_member", "councillor", ward(BODY_A, 3)),
];
const bodies: Record<string, string> = { [BODY_A]: "Kadamakkudy Grama Panchayat", [BODY_B]: "Mulavukad Grama Panchayat" };
const bodyName = (id: string) => (bodies[id] ? { en: bodies[id], ml: bodies[id] } : undefined);

describe("sharedSlugPeople (#42)", () => {
  it("lists each person who shares the slug once, with office and place, linked by API ID", () => {
    const people = sharedSlugPeople(rows, "seena", bodyName);
    expect(people?.map((p) => p.id)).toEqual(["pap-person:seena-1", "pap-person:seena-2"]);
    expect(people?.[0].name.en).toBe("Seena");
    expect(people?.[0].office.en).toMatch(/, Ward 5 · Kadamakkudy Grama Panchayat$/);
    expect(people?.[1].office.en).toMatch(/, Ward 12 · Mulavukad Grama Panchayat$/);
    for (const person of people ?? []) expect(person.href).toBe(`/member/${person.id}`);
  });

  it("is null for a slug only one person has, and for an unknown slug", () => {
    expect(sharedSlugPeople(rows, "anil", bodyName)).toBeNull();
    expect(sharedSlugPeople(rows, "nobody", bodyName)).toBeNull();
  });
});
