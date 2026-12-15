import { beforeEach, describe, expect, it } from "vitest";
import { CURRENT_TERMS } from "@/lib/mock-data";
import { useTermStore } from "./term-store";

describe("useTermStore", () => {
  beforeEach(() => useTermStore.setState({ terms: CURRENT_TERMS }));

  it("starts on the current terms", () => {
    expect(useTermStore.getState().terms).toEqual(CURRENT_TERMS);
  });

  it("changes one group and keeps the others", () => {
    useTermStore.getState().setTerm("assembly", "a15");
    expect(useTermStore.getState().terms).toEqual({ ...CURRENT_TERMS, assembly: "a15" });
  });
});
