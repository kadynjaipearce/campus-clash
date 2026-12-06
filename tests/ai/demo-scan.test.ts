import { existsSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clinicalNotes } from "@/app/note-checks";
import { patientFor } from "@/app/patient-fixtures";
import { reports } from "@/app/report-fixtures";
import { checkScan, scanOutput, scanPrompt, scanSystem } from "@/lib/ai-scan";
import { linesThatMatter, readRows } from "@/lib/lab-rows";
import { pagesOf } from "../pdf-text";

// A live call that writes the saved AI scan /demo plays. Run with `pnpm ai:scan-demo` (or `pnpm test:ai`).
// Skipped in `pnpm test` so the commit hook never spends money or needs the network.
const run = Boolean(process.env.RUN_AI_TESTS);

describe.skipIf(!run)("AI scan of Marcus Bell's report, saved for /demo", () => {
  it("reads the real PDF rows, keeps only findings that are on the report, and saves the answer", async () => {
    if (existsSync(".env")) process.loadEnvFile(".env");
    const { chatJson, models } = await import("@/lib/openrouter");
    const report = reports.find((r) => r.id === "annual")!;
    const patient = patientFor(report.id);
    const note = clinicalNotes[report.id];
    const rows = readRows(await pagesOf(report.file.replace("/reports/", "")));
    const context = [
      `Report: ${report.title}, collected ${report.collected}. Tests ordered: ${report.ordered}.`,
      patient ? `Patient: ${patient.sex}, ${patient.age}.` : "",
      `Why it was ordered: ${report.whyOrdered}`,
      `Previous visit, ${report.previousVisit.date}: ${report.previousVisit.summary}`,
    ];

    const out = await chatJson(models.suggest, [{ role: "system", content: scanSystem }, { role: "user", content: scanPrompt(context, note, rows) }], "scan", scanOutput, 4000);
    const { findings, dropped } = checkScan(out, rows, note);
    console.log(JSON.stringify(out, null, 2));

    expect(dropped).toEqual([]);
    // It found every result the lab flagged, and the note conflict.
    expect(findings.filter((f) => f.kind === "flag").map((f) => f.label).toSorted()).toEqual(linesThatMatter(rows).map((l) => l.label).toSorted());
    expect(findings.some((f) => f.kind === "note")).toBe(true);
    writeFileSync("src/app/demo/ai-scan-annual.json", `${JSON.stringify({ model: models.suggest, made: new Date().toISOString().slice(0, 10), ...out }, null, 2)}\n`);
  }, 180_000);
});
