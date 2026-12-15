import { describe, expect, it } from "vitest";
import { officeOf } from "./office";

describe("officeOf", () => {
  it("gives each office row its page office", () => {
    expect(officeOf({ level: "mla", role: "mla" })).toBe("mla");
    expect(officeOf({ level: "local_body_head", role: "chairperson" })).toBe("chairperson");
    expect(officeOf({ level: "ward_member", role: "councillor" })).toBe("councillor");
    // A panchayat's ward members have the role "ward_member".
    expect(officeOf({ level: "ward_member", role: "ward_member" })).toBe("member");
  });

  it("has no page for other offices", () => {
    expect(officeOf({ level: "local_body_deputy", role: "vice_president" })).toBeNull();
    expect(officeOf({ level: "local_body_head", role: "vice_president" })).toBeNull();
    expect(officeOf({ level: "minister", role: "minister" })).toBeNull();
  });
});
