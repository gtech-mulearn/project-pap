import { describe, expect, it } from "vitest";
import { fundGroups } from "./project-summary";
import type { PersonProject } from "./person.types";

const project = (id: string, group: string | null): PersonProject => ({
  id,
  title: { en: id },
  status: "completed",
  fund: group ? { group, name: { en: `${group} fund` } } : null,
  sanctionedPaise: null,
  sourceId: null,
});

describe("fundGroups", () => {
  it("counts projects per fund group in first-seen order, skipping projects with no fund", () => {
    expect(fundGroups([project("a", "mla"), project("b", "mp"), project("c", "mla"), project("d", null)])).toEqual([
      { group: "mla", name: { en: "mla fund" }, count: 2 },
      { group: "mp", name: { en: "mp fund" }, count: 1 },
    ]);
  });
});
