import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("keeps a theme text size next to a text colour", () => {
    expect(cn("text-button text-primary-foreground")).toBe("text-button text-primary-foreground");
  });

  it("lets a later theme text size replace an earlier one", () => {
    expect(cn("text-body", "text-lead")).toBe("text-lead");
  });

  it("lets a later radius replace a custom theme radius", () => {
    expect(cn("rounded-panel", "rounded-none")).toBe("rounded-none");
    expect(cn("rounded-panel", "rounded-sm")).toBe("rounded-sm");
  });
});
