import { describe, expect, it } from "vitest";
import { noteChecks } from "@/app/note-checks";
import { reports } from "@/app/report-fixtures";
import { suggestionPrompt } from "@/app/suggestion-prompt";

const report = (id: string) => reports.find((r) => r.id === id)!;

describe("suggestionPrompt", () => {
  it("gives the model the result, the patient and the history it must compare against", () => {
    const annual = report("annual");
    const egfr = annual.findings.find((f) => f.id === "egfr")!;
    const prompt = suggestionPrompt(annual, egfr);
    expect(prompt).toContain('Result "eGFR": 54 mL/min/1.73m2, lab flag Low.');
    expect(prompt).toContain("Patient: Male, 51.");
    expect(prompt).toContain("Previous visit, 28 Nov 2025: Blood pressure controlled on ramipril. eGFR 68");
    expect(prompt).toContain("The GP's note from the consult: Annual review.");
  });

  it("leaves the note out when the report has no consult note", () => {
    const wound = report("wound");
    expect(suggestionPrompt(wound, wound.findings[0]!)).not.toContain("The GP's note");
  });

  it("frames a note check as the note against the report, with the consult note", () => {
    const sti = report("sti");
    const prompt = suggestionPrompt(sti, noteChecks.sti![0]);
    expect(prompt).toContain('Note check "Bloods declined". The note says: "Patient declined bloods.". The report shows: The lab received urine and serum.');
    expect(prompt).toContain("The GP's note from the consult: New partner, no symptoms.");
  });
});
