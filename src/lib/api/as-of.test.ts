import { expect, it, vi } from "vitest";

// Outside a server render React's cache() keeps nothing: stand in for one page render.
vi.mock("react", () => ({
  cache: <T>(make: () => T) => {
    let made: T | undefined;
    return () => (made ??= make());
  },
}));

const { noteAsOf, pageAsOf } = await import("./as-of");

it("gives the page the date of its oldest answer, and none before an answer is read", () => {
  expect(pageAsOf()).toBeUndefined();
  noteAsOf("2026-12-29");
  noteAsOf("2026-12-27"); // a saved answer, served while the API is down (#57)
  noteAsOf(undefined);
  noteAsOf("2026-12-28");
  expect(pageAsOf()).toBe("2026-12-27");
});
