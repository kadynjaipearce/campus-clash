import { describe, expect, it } from "vitest";
import { linesThatMatter, readRows } from "@/lib/lab-rows";

// Text items in the order pdf.js returns them, as on pages 6 and 9 of the annual health check.
const page6 = [
  "ELECTROLYTES, UREA AND CREATININE", "Test", "Result", "Flag", "Units", "Reference",
  "Sodium", "140", "mmol/L", "135 - 145",
  "eGFR (CKD-EPI 2021)", "54", "Low", "mL/min/1.73m2", "> 60",
  "LIPID STUDIES (FASTING)",
  "LDL cholesterol (calculated)", "4.9", "High", "mmol/L", "< 3.5",
  "Urine creatinine", "9.2", "mmol/L",
  "Thyroid stimulating hormone", "1.8", "mIU/L", "0.4 - 4.0",
];
const page9 = [
  "eGFR, 14 Dec 2023", "78", "mL/min/1.73m2", "> 60",
  "eGFR, 28 Nov 2025", "68", "mL/min/1.73m2", "> 60",
  "LDL cholesterol, 28 Nov 2025", "3.9", "mmol/L", "< 3.5",
];

describe("readRows", () => {
  it("reads every result row with its flag, units and reference, and skips rows without a reference", () => {
    expect(readRows([page6])).toEqual([
      { page: 1, label: "Sodium", result: "140", units: "mmol/L", reference: "135 - 145" },
      { page: 1, label: "eGFR (CKD-EPI 2021)", result: "54", flag: "Low", units: "mL/min/1.73m2", reference: "> 60" },
      { page: 1, label: "LDL cholesterol (calculated)", result: "4.9", flag: "High", units: "mmol/L", reference: "< 3.5" },
      { page: 1, label: "Thyroid stimulating hormone", result: "1.8", units: "mIU/L", reference: "0.4 - 4.0" },
    ]);
  });
});

describe("linesThatMatter", () => {
  it("keeps only flagged results from this report and adds the latest earlier value", () => {
    expect(linesThatMatter(readRows([page6, page9]))).toEqual([
      { page: 1, label: "eGFR (CKD-EPI 2021)", result: "54", flag: "Low", units: "mL/min/1.73m2", reference: "> 60", before: { date: "28 Nov 2025", result: "68" } },
      { page: 1, label: "LDL cholesterol (calculated)", result: "4.9", flag: "High", units: "mmol/L", reference: "< 3.5", before: { date: "28 Nov 2025", result: "3.9" } },
    ]);
  });

  it("leaves out the earlier value when the report has none", () => {
    expect(linesThatMatter(readRows([page6]))[0]?.before).toBeUndefined();
  });
});
