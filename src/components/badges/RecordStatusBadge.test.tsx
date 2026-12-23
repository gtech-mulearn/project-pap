// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { t } from "@/lib/i18n";
import { RecordStatusBadge } from "./RecordStatusBadge";
import { RECORD_STATUS } from "./record-status";

afterEach(cleanup);

describe("RecordStatusBadge", () => {
  it("says a work or promise with no official record has none yet, never that it has not started (#35)", () => {
    render(<RecordStatusBadge lang="en" status="no_record" />);
    expect(screen.getByText("No official record yet")).toBeTruthy();
    expect(screen.queryByText("Not started")).toBeNull();
  });

  it("uses the same words in Malayalam", () => {
    render(<RecordStatusBadge lang="ml" status="no_record" />);
    expect(screen.getByText(t("ml", "mla.no_official_record_yet"))).toBeTruthy();
    expect(screen.queryByText("തുടങ്ങിയിട്ടില്ല")).toBeNull();
  });

  it("gives no status the not-started label: the API has no such status", () => {
    expect(Object.values(RECORD_STATUS).map((s) => s.label)).not.toContain("mla.not_started");
  });
});
