import { describe, expect, it } from "vitest";
import { countByStatus, promiseYears } from "./promise-summary";
import type { PersonPromise } from "./person.types";

const promise = (status: PersonPromise["status"], year: number | null): PersonPromise => ({
  id: `${status}-${year}`,
  title: { en: "A promise" },
  category: null,
  status,
  evidence: null,
  year,
});

describe("promise summary", () => {
  const promises = [promise("completed", 2026), promise("completed", 2021), promise("stalled", 2026), promise("no_record", null)];

  it("lists the election years newest first, once each", () => {
    expect(promiseYears(promises)).toEqual([2026, 2021]);
  });

  it("counts promises per status", () => {
    expect(countByStatus(promises)).toEqual({ completed: 2, stalled: 1, no_record: 1 });
  });
});
