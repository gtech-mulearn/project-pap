import { describe, expect, it } from "vitest";
import { statesFor, twoFactor } from "./StaffAccounts";

const roles = [
  { code: "checker" as const, label: "Checker", description: "", national: false, requires_mfa: false },
  { code: "admin" as const, label: "Admin", description: "", national: true, requires_mfa: true },
];
const states = [
  { code: "in", label: "National" },
  { code: "kl", label: "Keralam" },
];
const grant = (role: "checker" | "admin") => ({ id: role, role, state: "kl", district_id: null, starts_at: "", expires_at: null, revoked_at: null });

describe("twoFactor", () => {
  it("flags a missing 2FA only when a role needs it", () => {
    expect(twoFactor({ mfa_enrolled: false, roles: [grant("checker"), grant("admin")] }, roles)).toBe("missing");
    expect(twoFactor({ mfa_enrolled: false, roles: [grant("checker")] }, roles)).toBe("optional");
    expect(twoFactor({ mfa_enrolled: true, roles: [grant("admin")] }, roles)).toBe("on");
  });
});

describe("statesFor", () => {
  it("offers National only to a role that may be national", () => {
    expect(statesFor("checker", { roles, states }).map((s) => s.code)).toEqual(["kl"]);
    expect(statesFor("admin", { roles, states }).map((s) => s.code)).toEqual(["in", "kl"]);
  });
});
