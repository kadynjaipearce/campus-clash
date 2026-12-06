import type { CheckedFinding } from "@/lib/ai-scan";
import type { LabRow } from "@/lib/lab-rows";
import type { Item } from "../note-checks";
import type { Finding, Report } from "../report-fixtures";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const value = (r: LabRow) => `${r.result} ${r.units}`.trim();
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
// The first line of the notes names the patient, as a GP would write it.
export const patientOf = (notes: string) => notes.trim().split("\n")[0].trim().slice(0, 80) || "Uploaded patient";
// "blood-panel.pdf" reads as "Blood panel".
export const titleOf = (fileName: string) => {
  const t = fileName.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim();
  return t ? t[0].toUpperCase() + t.slice(1) : "Uploaded lab report";
};

// Turns a checked AI scan into a report the review page opens like any other:
// lab results become findings, note conflicts become note checks, and flags the AI left out are added back.
export function buildReport(
  id: string, file: string, title: string, notes: string,
  findings: readonly CheckedFinding[], added: readonly LabRow[], collected: string,
): { report: Report; checks: Item[] } {
  const results: Finding[] = [
    ...findings.filter((f) => f.kind !== "note").map((f): Finding => ({
      id: `${f.kind}-${slug(f.label)}`, name: f.title, anchor: f.label, result: value(f.row),
      flag: f.kind === "flag" ? f.row.flag : undefined, reason: `${f.detail} ${f.means}`,
      suggestion: f.kind === "flag" ? f.means : undefined,
    })),
    ...added.map((r): Finding => ({
      id: `flag-${slug(r.label)}`, name: r.label, anchor: r.label, result: value(r), flag: r.flag,
      reason: `The lab flagged ${r.label} ${r.flag}: ${value(r)}, range ${r.reference}, page ${r.page}.`,
    })),
  ];
  const checks: Item[] = findings.filter((f) => f.kind === "note").map((f) => ({
    id: `note-${slug(f.label)}`, kind: "note", name: f.title, claim: f.claim, anchor: f.label,
    result: `${f.label} ${value(f.row)}`, reason: `${f.detail} ${f.means}`, suggestion: f.means,
  }));
  const flags = results.filter((f) => f.flag).length;
  const urgency = [flags ? count(flags, "lab flag", "lab flags") : "No lab flags", checks.length ? count(checks.length, "note conflict", "note conflicts") : ""].filter(Boolean).join(", ");
  return {
    report: {
      id, file, title, ordered: "As listed on the report", patient: patientOf(notes), order: "Uploaded", collected,
      whyOrdered: "See your note.", previousVisit: { date: "as noted", summary: "See your note." },
      priority: 0, urgency, waiting: 0, findings: results,
    },
    checks,
  };
}
