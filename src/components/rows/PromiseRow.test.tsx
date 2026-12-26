// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { PersonPromise } from "@/lib/person/person.types";
import { PromiseRow } from "./PromiseRow";

afterEach(cleanup);

const promise: PersonPromise = {
  id: "p1",
  title: { en: "Piped drinking water" },
  category: null,
  status: "no_record",
  evidence: null,
  year: 2024,
};

describe("PromiseRow", () => {
  it("says a promise with no official record has none yet once, in its badge (#35)", () => {
    render(<PromiseRow lang="en" promise={promise} />);
    expect(screen.getAllByText("No official record yet")).toHaveLength(1);
  });
});
