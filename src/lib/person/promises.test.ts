import { describe, expect, it } from "vitest";
import type { ManifestoApi, PersonManifestoApi, PromiseApi } from "@/lib/api/types";
import { frontOf, toPersonPromise } from "./promises";

const manifesto = (via: PersonManifestoApi["via"], issuer: string, frontShort?: string): PersonManifestoApi =>
  ({
    id: `m-${issuer}`,
    issuer: { id: issuer, name: { en: issuer.split("/").pop()!.toUpperCase() }, kind: via === "front" ? "front" : "party" },
    election: { id: "ac-2026", name: { en: "Kerala Assembly 2026" }, year: 2026 },
    via,
    through_party: via === "own" ? null : { id: "pap-party:in/inc", name: { en: "Indian National Congress" }, short_name: { en: "INC" } },
    through_front: via === "front" ? { id: issuer, name: { en: "United Democratic Front" }, short_name: frontShort ? { en: frontShort } : null } : null,
  }) as unknown as PersonManifestoApi;

describe("frontOf", () => {
  it("names the front for a manifesto the person stood on through their front (#38)", () => {
    expect(frontOf(manifesto("front", "pap-front:in/udf", "UDF"))).toEqual({ en: "UDF" });
    // No short name: the front's name, as the API gives it.
    expect(frontOf(manifesto("front", "pap-front:in/udf"))).toEqual({ en: "United Democratic Front" });
  });

  it("names the party for a manifesto the person stood on through their party", () => {
    expect(frontOf(manifesto("party", "pap-party:in/inc"))).toEqual({ en: "INC" });
  });

  it("is null for their own manifesto, and for a plain list item", () => {
    expect(frontOf(manifesto("own", "pap-person:x"))).toBeNull();
    expect(frontOf({ issuer: { id: "pap-front:in/udf", name: { en: "UDF" }, kind: "front" } } as unknown as ManifestoApi)).toBeNull();
  });
});

describe("toPersonPromise", () => {
  const row = { id: "p1", text: null, topic: null, status: "no_record", evidence_count: 0 } as unknown as PromiseApi;

  it("carries the front only for a front's promise", () => {
    expect(toPersonPromise(row, 2026, { en: "UDF" }).front).toEqual({ en: "UDF" });
    expect("front" in toPersonPromise(row, 2026)).toBe(false);
  });
});
