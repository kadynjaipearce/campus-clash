import { clinicalNotes, type Item } from "./note-checks";
import { patientFor } from "./patient-fixtures";
import type { Report } from "./report-fixtures";

// The model drafts; the GP decides. Kept short so it fits the suggestion chip and reads like a GP's own note.
export const suggestionSystem = [
  "You draft the reasoning a GP records when signing off one item on a pathology report.",
  "The GP reads your draft, edits it or ignores it, and makes the decision. You never decide for them.",
  "Write one or two short sentences in plain clinical note style: what the result means for this patient, then the next step.",
  "Use only facts given below. Compare with previous values when they are given. Never invent results, doses, dates or history.",
  "Interpret each result only for what that test measures. Do not infer immunity, diagnoses or causes it cannot show.",
  "The report is the source of truth. The GP's note can be wrong: where it disagrees with the report, follow the report.",
  "For a note check, say what the record should now say and why.",
  "At most 280 characters. No dashes, no markdown, no greeting.",
].join("\n");

export function suggestionPrompt(report: Report, item: Item): string {
  const patient = patientFor(report.id);
  const note = clinicalNotes[report.id];
  return [
    `Report: ${report.title}, collected ${report.collected}. Tests ordered: ${report.ordered}.`,
    patient ? `Patient: ${patient.sex}, ${patient.age}.` : "",
    `Why it was ordered: ${report.whyOrdered}`,
    `Previous visit, ${report.previousVisit.date}: ${report.previousVisit.summary}`,
    note ? `The GP's note from the consult: ${note}` : "",
    `Every result on this report: ${report.findings.map((f) => `${f.name} ${f.result}${f.flag ? ` (${f.flag})` : ""}`).join("; ")}.`,
    "",
    item.kind === "note"
      ? `Note check "${item.name}". The note says: "${item.claim}". The report shows: ${item.result}. ${item.reason}`
      : `Result "${item.name}": ${item.result}${item.flag ? `, lab flag ${item.flag}` : ", no lab flag"}. ${item.reason}`,
  ].join("\n");
}
