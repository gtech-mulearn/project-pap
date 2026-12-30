// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MyArea, SaveAreaButton } from ".";
import { parseArea } from "./saved-area";

const ward = { path: "/ward/alangad-grama-panchayat-ward-1", name: { en: "Ward 1, Alangad", ml: "വാർഡ് 1, ആലങ്ങാട്" } };
const place = { path: "/place/kalamassery", name: { en: "Kalamassery", ml: "കളമശ്ശേരി" } };

// Node 26 has its own localStorage, which is off without a flag and hides jsdom's: a plain one stands in.
let stored: Map<string, string>;
beforeEach(() => {
  stored = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
    removeItem: (k: string) => stored.delete(k),
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("My area (#112)", () => {
  it("shows the saved ward on Home in the page's language, and removes it", () => {
    render(<><SaveAreaButton lang="en" area={ward} /><MyArea lang="ml" /></>);
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Save as my area" }));
    const link = screen.getByRole("link", { name: /വാർഡ് 1, ആലങ്ങാട്/ });
    expect(link.getAttribute("href")).toBe(`/ml${ward.path}`);
    fireEvent.click(screen.getByRole("button", { name: "Remove from my area" }));
    expect(screen.queryByRole("link")).toBeNull();
    expect(stored.size).toBe(0);
  });

  it("replaces the earlier area when another one is saved", () => {
    render(<><SaveAreaButton lang="en" area={ward} /><SaveAreaButton lang="en" area={place} /><MyArea lang="en" /></>);
    fireEvent.click(screen.getAllByRole("button", { name: "Save as my area" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Save as my area" }));
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([place.path]);
  });

  it("still draws the page when the browser blocks storage", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
    render(<><SaveAreaButton lang="en" area={ward} /><MyArea lang="en" /></>);
    fireEvent.click(screen.getByRole("button", { name: "Save as my area" }));
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("ignores anything stored that is not an area page of this site", () => {
    expect(parseArea(JSON.stringify(ward))).toEqual(ward);
    const bad = [null, "", "{", "null", "5", "{}", JSON.stringify({ ...ward, path: "//evil.example/ward/x" }), JSON.stringify({ ...ward, path: "javascript:alert(1)" }), JSON.stringify({ path: ward.path, name: { en: "x" } })];
    expect(bad.map(parseArea)).toEqual(bad.map(() => null));
  });
});
