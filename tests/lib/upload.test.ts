import { describe, expect, it } from "vitest";
import { buildReport, patientOf, titleOf } from "@/app/upload/build-report";
import { scanUpload } from "@/app/upload/actions";
import { flagsMissing, type CheckedFinding } from "@/lib/ai-scan";
import type { LabRow } from "@/lib/lab-rows";

const ferritin: LabRow = { page: 1, label: "Ferritin", result: "12", flag: "Low", units: "ug/L", reference: "30 - 400" };
const hba1c: LabRow = { page: 2, label: "HbA1c", result: "48", flag: "High", units: "mmol/mol", reference: "< 42" };
const hb: LabRow = { page: 1, label: "Haemoglobin", result: "131", units: "g/L", reference: "120 - 160" };
const oldFerritin: LabRow = { page: 3, label: "Ferritin, 3 Sep 2026", result: "25", flag: "Low", units: "ug/L", reference: "30 - 400" };
const found = (kind: CheckedFinding["kind"], row: LabRow, claim = ""): CheckedFinding => ({ kind, label: row.label, result: row.result, claim, title: `Plain ${row.label}`, detail: "Detail.", means: "Means.", row });
const notes = "e2e-Ines Okafor, 34, female\nTired for three months. Iron improving on tablets.";

describe("lab flags the AI leaves out", () => {
  it("are found so the upload can add them back, ignoring earlier dated results", () => {
    expect(flagsMissing([found("flag", ferritin)], [ferritin, hba1c, hb, oldFerritin])).toEqual([hba1c]);
    expect(flagsMissing([found("flag", ferritin), found("flag", hba1c)], [ferritin, hba1c, hb])).toEqual([]);
  });

  it("count as missing when the AI called a flagged result something else", () => {
    expect(flagsMissing([found("note", hba1c, "No diabetes.")], [hba1c])).toEqual([hba1c]);
  });
});

describe("building a reviewable report from an upload", () => {
  it("turns results into findings, note conflicts into note checks, and adds back missed flags", () => {
    const { report, checks } = buildReport("upload-1", "blob:x", "Blood panel", notes, [found("flag", ferritin), found("normal", hb), found("note", ferritin, "Iron improving on tablets.")], [hba1c], "6 Dec 2026");
    expect(report.findings).toEqual([
      { id: "flag-ferritin", name: "Plain Ferritin", anchor: "Ferritin", result: "12 ug/L", flag: "Low", reason: "Detail. Means.", suggestion: "Means." },
      { id: "normal-haemoglobin", name: "Plain Haemoglobin", anchor: "Haemoglobin", result: "131 g/L", flag: undefined, reason: "Detail. Means.", suggestion: undefined },
      { id: "flag-hba1c", name: "HbA1c", anchor: "HbA1c", result: "48 mmol/mol", flag: "High", reason: "The lab flagged HbA1c High: 48 mmol/mol, range < 42, page 2." },
    ]);
    expect(checks).toEqual([{ id: "note-ferritin", kind: "note", name: "Plain Ferritin", claim: "Iron improving on tablets.", anchor: "Ferritin", result: "Ferritin 12 ug/L", reason: "Detail. Means.", suggestion: "Means." }]);
    expect(report).toMatchObject({ id: "upload-1", file: "blob:x", title: "Blood panel", patient: "e2e-Ines Okafor, 34, female", collected: "6 Dec 2026", priority: 0, urgency: "2 lab flags, 1 note conflict" });
  });

  it("says plainly when nothing was flagged", () => {
    expect(buildReport("u", "f", "t", notes, [found("normal", hb)], [], "d").report.urgency).toBe("No lab flags");
  });

  it("names the patient from the first line of the notes", () => {
    expect(patientOf("  Ines Okafor, 34\nTired.")).toBe("Ines Okafor, 34");
    expect(patientOf("   ")).toBe("Uploaded patient");
  });

  it("names the report after the file", () => {
    expect(titleOf("blood-panel.pdf")).toBe("Blood panel");
    expect(titleOf("Annual_Health_Check.PDF")).toBe("Annual Health Check");
    expect(titleOf(".pdf")).toBe("Uploaded lab report");
  });
});

describe("the upload scan action", () => {
  it("refuses missing or malformed input before calling any AI", async () => {
    const error = { ok: false, error: "Add your notes and a PDF with a results table." };
    expect(await scanUpload({})).toEqual(error);
    expect(await scanUpload({ notes: "  ", rows: [ferritin] })).toEqual(error);
    expect(await scanUpload({ notes, rows: [] })).toEqual(error);
    expect(await scanUpload({ notes, rows: [{ ...ferritin, page: 0 }] })).toEqual(error);
    expect(await scanUpload({ notes: "x".repeat(6001), rows: [ferritin] })).toEqual(error);
    expect(await scanUpload({ notes, rows: [ferritin], role: "admin" })).toEqual(error);
  });
});
