"use server";

import { checkScan, flagsMissing, scanOutput, scanPrompt, scanSystem, type CheckedFinding, type ScanOutput } from "@/lib/ai-scan";
import type { LabRow } from "@/lib/lab-rows";
import { chatJson, models } from "@/lib/openrouter";
import { ai } from "@/lib/secrets";
import { uploadInput } from "./schemas";

export type UploadScan =
  | { ok: true; findings: CheckedFinding[]; knows: ScanOutput["knows"]; added: LabRow[] }
  | { ok: false; error: string };

// Claude reads the uploaded report's rows next to the GP's note. Only findings that are really on the report come back,
// and any lab flag Claude left out is returned in `added` so it can be shown anyway.
export async function scanUpload(input: unknown): Promise<UploadScan> {
  const parsed = uploadInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Add your notes and a PDF with a results table." };
  if (!ai.OPENROUTER_API_KEY) return { ok: false, error: "The AI scan is not set up on this server." };
  const { notes, rows } = parsed.data;
  // One box holds everything the GP knows: who the patient is, why the tests were ordered, earlier visits and their note.
  const context = ["The GP's note below covers the patient, why the tests were ordered and any earlier visit. Treat all of it as the note."];
  try {
    const out = await chatJson(models.suggest, [{ role: "system", content: scanSystem }, { role: "user", content: scanPrompt(context, notes, rows) }], "scan", scanOutput, 4000);
    const { findings } = checkScan(out, rows, notes);
    return { ok: true, findings, knows: out.knows, added: flagsMissing(findings, rows) };
  } catch (error) {
    console.error("upload scan failed", error);
    return { ok: false, error: "The AI scan failed. Try again." };
  }
}
