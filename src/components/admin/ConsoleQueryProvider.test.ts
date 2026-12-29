import { describe, expect, it } from "vitest";
import { StaffError } from "@/lib/staff/client";
import { retryRead } from "./ConsoleQueryProvider";

const failed = (status: number, code = "x") => new StaffError(status, code, "", null);

describe("retryRead", () => {
  it("shows a refusal at once", () => {
    for (const status of [401, 403, 404, 422]) expect(retryRead(0, failed(status))).toBe(false);
  });
  it("asks again twice after a lost connection or a server failure", () => {
    for (const error of [failed(502, "network"), failed(500), new TypeError("fetch failed")]) {
      expect(retryRead(0, error)).toBe(true);
      expect(retryRead(1, error)).toBe(true);
      expect(retryRead(2, error)).toBe(false);
    }
  });
});
