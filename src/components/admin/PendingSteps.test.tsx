// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Me } from "@/lib/staff/client";

const api = vi.hoisted(() => ({ staff: vi.fn() }));
vi.mock("@/lib/staff/client", async (original) => ({ ...(await original<typeof import("@/lib/staff/client")>()), staff: api.staff }));

import { PendingSteps } from "./PendingSteps";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("connecting a phone offers a QR code drawn on the page, and the key to type", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  api.staff.mockResolvedValue({ secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", otpauth_uri: "otpauth://totp/PAP:editor?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=PAP" });
  render(<PendingSteps me={{ pending: ["mfa_enrolment_required"] } as Me} onDone={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Start" }));

  const qr = await screen.findByRole("img", { name: /QR code/ });
  expect(qr.tagName).toBe("svg");
  expect(qr.querySelector("image")).toBeNull();
  expect(screen.getByText("JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP")).toBeTruthy();
  expect(api.staff.mock.calls).toEqual([["auth/me/mfa/enrol", { method: "POST" }]]);
  expect(fetch).not.toHaveBeenCalled();
});
