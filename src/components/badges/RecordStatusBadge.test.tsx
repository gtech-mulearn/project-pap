// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { liveCopy } from "@/data/live-copy";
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

  it("uses the same words in Malayalam as the record pages", () => {
    render(<RecordStatusBadge lang="ml" status="no_record" />);
    expect(screen.getByText("ഔദ്യോഗിക രേഖ ഇതുവരെ ഇല്ല")).toBeTruthy();
    expect(t("ml", "mla.no_official_record_yet")).toBe(liveCopy.projects.status.no_record.ml);
    expect(screen.queryByText("തുടങ്ങിയിട്ടില്ല")).toBeNull();
  });

  it("labels every status in words of its own, none as not started", () => {
    const labels = Object.values(RECORD_STATUS).map((s) => t("en", s.label));
    expect(labels).not.toContain("Not started");
  });
});
