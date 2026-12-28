// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GLANCE_MISSING } from "@/lib/district";
import type { GlanceValues } from "@/lib/district";
import { GlanceArt } from "./GlanceArt";

afterEach(cleanup);

const values = (money: string): GlanceValues => ({
  district: "Ernakulam",
  reps: "8",
  mp: "1",
  mla: "7",
  works: "99",
  worksNote: "",
  seats: "7",
  funds: money,
  fundsNote: money === GLANCE_MISSING ? "Not added yet" : "",
  mlaFunds: money,
  mpFunds: money,
  mpFundsNote: "",
  plan: money,
  planNote: money === GLANCE_MISSING ? "Not added yet" : "",
});

/** The art's text, in drawing order, as a reader or a copy would get it. */
const textOf = (container: HTMLElement) =>
  [...container.querySelectorAll("text")].map((node) => node.textContent).filter(Boolean);

describe("GlanceArt money cards", () => {
  for (const kind of ["bag", "hand"] as const) {
    it(`draws a single dash and no rupee signs on the ${kind} while its figure is missing (#40)`, () => {
      const { container } = render(<GlanceArt kind={kind} lang="en" values={values(GLANCE_MISSING)} flipped={false} />);
      const text = textOf(container);
      expect(text).not.toContain("₹");
      expect(text.filter((item) => item === GLANCE_MISSING)).toHaveLength(1);
    });

    it(`keeps the ${kind}'s rupee signs once its figure is loaded`, () => {
      const { container } = render(<GlanceArt kind={kind} lang="en" values={values("₹16.55")} flipped={false} />);
      expect(textOf(container)).toContain("₹");
    });
  }
});
