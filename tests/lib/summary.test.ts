import { describe, expect, it } from "vitest";
import { reports } from "@/app/report-fixtures";
import { summaries } from "@/app/summaries";

describe("summaries", () => {
  it("covers every report with a non-empty summary", () => {
    for (const report of reports) {
      expect(summaries[report.id]?.trim()).toBeTruthy();
    }
  });
});
