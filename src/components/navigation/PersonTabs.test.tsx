// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PersonTabs } from "./PersonTabs";

afterEach(cleanup);

describe("PersonTabs", () => {
  it("marks the open tab and links the rest", () => {
    render(<PersonTabs lang="en" slug="v-e-abdul-gafoor" active="overview" counts={{ sources: 3 }} />);
    expect(screen.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Sources 3" }).getAttribute("href")).toBe(
      "/candidate/v-e-abdul-gafoor/sources",
    );
    expect(screen.getByRole("link", { name: "Projects" }).getAttribute("aria-current")).toBeNull();
  });

  it("links to the Malayalam pages in Malayalam", () => {
    render(<PersonTabs lang="ml" slug="x" active="overview" />);
    expect(screen.getByRole("link", { name: "അവലോകനം" }).getAttribute("href")).toBe("/ml/candidate/x");
  });

  it("leaves out the tabs a person's page does not have", () => {
    render(<PersonTabs lang="en" slug="hibi-eden" active="overview" omit={["questions"]} />);
    expect(screen.queryByRole("link", { name: /Niyamasabha/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Sources" })).toBeTruthy();
  });
});
