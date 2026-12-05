import { describe, expect, it } from "vitest";
import { cn } from "./utils";

/** cn() = clsx + tailwind-merge extended with this theme's scales (lib/utils.ts). */
describe("cn", () => {
  it("joins conditional classes (clsx)", () => {
    const on = true;
    const off = false;
    expect(cn("a", on && "b", off && "c", undefined, ["d"])).toBe("a b d");
  });

  it("t-caption replaces a primitive's text-sm (both set the font size)", () => {
    expect(cn("text-sm text-muted-foreground", "t-caption")).toBe("text-muted-foreground t-caption");
  });

  it("text-title / text-strong replace a font size but keep the text colour", () => {
    expect(cn("text-sm", "text-title")).toBe("text-title");
    expect(cn("text-primary", "text-strong")).toBe("text-primary text-strong");
    expect(cn("text-strong", "text-foreground")).toBe("text-strong text-foreground");
  });

  it("rounded-pill replaces rounded-md", () => {
    expect(cn("rounded-md border", "rounded-pill")).toBe("border rounded-pill");
  });

  it("shadow-rest replaces shadow-sm", () => {
    expect(cn("shadow-sm p-4", "shadow-rest")).toBe("p-4 shadow-rest");
  });

  it("the later of two built-in conflicting classes wins", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });
});
