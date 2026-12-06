import { z } from "zod";
import type { LabRow } from "./lab-rows";

// The AI reading of a lab report: which results a GP should see, and where the GP's note disagrees with the lab.
// The model chooses and explains. checkScan keeps only findings whose test and value are really on the report.

const kind = z.enum(["flag", "normal", "note"]);
export const scanOutput = z.strictObject({
  findings: z.array(z.strictObject({
    kind,
    label: z.string(),
    result: z.string(),
    claim: z.string(),
    title: z.string(),
    detail: z.string(),
    means: z.string(),
  })),
  knows: z.array(z.strictObject({ kind, text: z.string() })),
});
export type ScanOutput = z.infer<typeof scanOutput>;
export type CheckedFinding = ScanOutput["findings"][number] & { row: LabRow };

export const scanSystem = [
  "You read a pathology report for a GP so they can see what matters without reading every line. The GP decides; you only point.",
  "You get every result row as: page | test | result | lab flag | units | reference range. Rows named like \"HbA1c, 28 Nov 2025\" are earlier results.",
  "You also get why the tests were ordered, the last visit and the GP's note.",
  "findings:",
  "kind flag: every current result the lab flagged.",
  "kind normal: up to four unflagged results that answer why the tests were ordered or rule out a worry.",
  "kind note: any statement in the GP's note that the results contradict. claim quotes that statement exactly from the note. label and result are the row that contradicts it.",
  "label and result are copied exactly from a current row, never an earlier dated row. claim is empty unless kind is note.",
  "Write for someone with no medical training. title: a plain name for the test, two to four words. detail: one sentence with the value and, when earlier results are given, how it changed. means: one sentence on why it matters for this patient.",
  "knows: three to five plain sentences on what the GP now knows, most important first, each with the kind of finding it comes from.",
  "Use only facts given. No dashes, no markdown.",
].join("\n");

export function scanPrompt(context: readonly string[], note: string | undefined, rows: readonly LabRow[]): string {
  return [
    ...context,
    note ? `The GP's note from the consult: ${note}` : "There is no GP note.",
    "",
    "Every result row on the report:",
    ...rows.map((r) => `${r.page} | ${r.label} | ${r.result} | ${r.flag ?? ""} | ${r.units} | ${r.reference}`),
  ].join("\n");
}

const dated = /, \d{1,2} [A-Z][a-z]{2} \d{4}$/;
const rank = { note: 0, flag: 1, normal: 2 } as const;

// Keeps a finding only when its test and value are on the report, its kind agrees with the lab's flag,
// and a note conflict quotes the note word for word. Everything else is dropped with the reason.
export function checkScan(out: ScanOutput, rows: readonly LabRow[], note: string | undefined): { findings: CheckedFinding[]; dropped: string[] } {
  const findings: CheckedFinding[] = [];
  const dropped: string[] = [];
  for (const f of out.findings) {
    const row = rows.find((r) => r.label === f.label && r.result === f.result && !dated.test(r.label));
    const problem = !row ? "not on the report"
      : f.kind === "flag" && !row.flag ? "the lab did not flag it"
      : f.kind === "normal" && row.flag ? "the lab flagged it"
      : f.kind === "note" && !(f.claim && note?.includes(f.claim)) ? "the claim is not in the note"
      : undefined;
    if (row && !problem) findings.push({ ...f, row });
    else dropped.push(`${f.label} ${f.result}: ${problem}`);
  }
  return { findings: findings.toSorted((a, b) => a.row.page - b.row.page || rank[a.kind] - rank[b.kind]), dropped };
}

// Lab flags the model left out. An upload adds them back, so a flagged result is never lost.
export function flagsMissing(findings: readonly CheckedFinding[], rows: readonly LabRow[]): LabRow[] {
  return rows.filter((r) => r.flag && !dated.test(r.label) && !findings.some((f) => f.kind === "flag" && f.label === r.label));
}
