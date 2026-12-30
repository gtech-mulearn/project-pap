import { describe, expect, it } from "vitest";
import type { PlaceDetail } from "@/lib/api/types";
import { placePageMeta } from "./place-meta";

const place = (type: string, name: string, holder?: { role: string; name: string }) =>
  ({
    id: "own",
    type,
    name: { value: { en: name } },
    representatives: [
      { level: "mp", role: "mp", for_place: { id: "around" }, person: { name: { en: "MP Around" } } },
      ...(holder ? [{ level: holder.role, role: holder.role, for_place: { id: "own" }, person: { name: { en: holder.name } } }] : []),
    ],
  }) as unknown as PlaceDetail;

describe("placePageMeta (#121)", () => {
  it("tells an assembly seat from the Lok Sabha seat of the same name, in both languages", () => {
    const [assembly, lokSabha] = [place("assembly_constituency", "Ernakulam"), place("lok_sabha_constituency", "Ernakulam")];
    expect(placePageMeta("en", "ernakulam", assembly).openGraph?.title).toBe("Ernakulam assembly constituency");
    expect(placePageMeta("en", "ernakulam-lok-sabha", lokSabha).openGraph?.title).toBe("Ernakulam Lok Sabha constituency");
    expect(placePageMeta("ml", "ernakulam", assembly).title).not.toBe(placePageMeta("ml", "ernakulam-lok-sabha", lokSabha).title);
  });

  it("names the seat's own holder, and nobody when none is on record", () => {
    const held = place("assembly_constituency", "Kalamassery", { role: "mla", name: "V. E. Abdul Gafoor" });
    expect(placePageMeta("en", "kalamassery", held).description).toBe("Kalamassery assembly constituency · MLA: V. E. Abdul Gafoor · Projects in this constituency");
    expect(placePageMeta("en", "pala", place("assembly_constituency", "Pala")).description).toBe("Pala assembly constituency · Projects in this constituency");
  });

  it("promises no projects on a local body's page, which shows none", () => {
    expect(placePageMeta("en", "alangad", place("local_body", "Alangad Grama Panchayat")).description).toBe("Alangad Grama Panchayat · Wards, funds and debt");
  });
});
