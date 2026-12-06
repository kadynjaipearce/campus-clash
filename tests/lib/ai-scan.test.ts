import { describe, expect, it } from "vitest";
import saved from "@/app/demo/ai-scan-annual.json";
import { clinicalNotes } from "@/app/note-checks";
import { checkScan, scanOutput, type ScanOutput } from "@/lib/ai-scan";
import { linesThatMatter, readRows, type LabRow } from "@/lib/lab-rows";
import { pagesOf } from "../pdf-text";

const rows: LabRow[] = [
  { page: 2, label: "Sodium", result: "140", units: "mmol/L", reference: "135 - 145" },
  { page: 6, label: "eGFR", result: "54", flag: "Low", units: "mL/min", reference: "> 60" },
  { page: 6, label: "eGFR, 28 Nov 2025", result: "68", units: "mL/min", reference: "> 60" },
  { page: 4, label: "HbA1c", result: "38", units: "mmol/mol", reference: "< 42" },
];
const note = "Type 2 diabetes, diet controlled.";
const finding = (f: Partial<ScanOutput["findings"][number]>): ScanOutput["findings"][number] => ({ kind: "normal", label: "", result: "", claim: "", title: "t", detail: "d", means: "m", ...f });
const check = (...findings: ScanOutput["findings"]) => checkScan({ findings, knows: [] }, rows, note);

describe("checking what the AI says against the report", () => {
  it("keeps findings that are on the report, in page order with note conflicts first", () => {
    const { findings, dropped } = check(
      finding({ kind: "flag", label: "eGFR", result: "54" }),
      finding({ kind: "normal", label: "HbA1c", result: "38" }),
      finding({ kind: "note", label: "HbA1c", result: "38", claim: "Type 2 diabetes, diet controlled." }),
    );
    expect(dropped).toEqual([]);
    expect(findings.map((f) => `${f.row.page} ${f.kind} ${f.label}`)).toEqual(["4 note HbA1c", "4 normal HbA1c", "6 flag eGFR"]);
  });

  it("drops a value the report does not have, and says why", () => {
    expect(check(finding({ label: "Sodium", result: "150" })).dropped).toEqual(["Sodium 150: not on the report"]);
    expect(check(finding({ label: "Magnesium", result: "0.9" })).dropped).toEqual(["Magnesium 0.9: not on the report"]);
  });

  it("drops an earlier dated result passed off as today's", () => {
    expect(check(finding({ label: "eGFR, 28 Nov 2025", result: "68" })).dropped).toEqual(["eGFR, 28 Nov 2025 68: not on the report"]);
  });

  it("drops a flag the lab did not raise, and a normal the lab flagged", () => {
    expect(check(finding({ kind: "flag", label: "Sodium", result: "140" })).dropped).toEqual(["Sodium 140: the lab did not flag it"]);
    expect(check(finding({ kind: "normal", label: "eGFR", result: "54" })).dropped).toEqual(["eGFR 54: the lab flagged it"]);
  });

  it("drops a note conflict whose claim is not in the GP's note", () => {
    expect(check(finding({ kind: "note", label: "HbA1c", result: "38", claim: "Has asthma." })).dropped).toEqual(["HbA1c 38: the claim is not in the note"]);
    expect(check(finding({ kind: "note", label: "HbA1c", result: "38", claim: "" })).dropped).toEqual(["HbA1c 38: the claim is not in the note"]);
  });
});

describe("the saved AI scan /demo plays, checked against Marcus Bell's real PDF", () => {
  it("is a valid answer, and every finding it makes is on the report", async () => {
    const pages = await pagesOf("annual-health-check.pdf");
    const real = readRows(pages);
    const { findings, dropped } = checkScan(scanOutput.parse({ findings: saved.findings, knows: saved.knows }), real, clinicalNotes.annual);
    expect(dropped).toEqual([]);
    expect(findings.filter((f) => f.kind === "flag").map((f) => f.label).toSorted()).toEqual(linesThatMatter(real).map((l) => l.label).toSorted());
    expect(findings.filter((f) => f.kind === "note").map((f) => f.claim)).toEqual(["Type 2 diabetes, diet controlled."]);
  });

  it("quotes no number in its wording that is not printed on the report", async () => {
    const printed = (await pagesOf("annual-health-check.pdf")).flat().join(" ");
    const wording = [...saved.findings.flatMap((f) => [f.detail, f.means]), ...saved.knows.map((k) => k.text)].join(" ");
    const numbers = [...new Set(wording.match(/\d+(\.\d+)?/g))];
    expect(numbers.length).toBeGreaterThan(10);
    expect(numbers.filter((n) => !new RegExp(`(^|[^\\d.])${n.replace(".", "\\.")}($|[^\\d.])`).test(printed))).toEqual([]);
  });
});
