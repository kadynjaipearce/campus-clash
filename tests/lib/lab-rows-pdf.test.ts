import fs from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { linesThatMatter, readRows } from "@/lib/lab-rows";
import { reports } from "@/app/report-fixtures";

// The same text extraction the /demo page does in the browser, run on the real PDF files.
async function pagesOf(file: string): Promise<string[][]> {
  const pdf = await getDocument({ data: new Uint8Array(fs.readFileSync(`public/reports/${file}`)), verbosity: 0 }).promise;
  const pages: string[][] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const text = await (await pdf.getPage(p)).getTextContent();
    pages.push(text.items.flatMap((it) => ("str" in it && it.str.trim() ? [it.str.trim()] : [])));
  }
  return pages;
}

describe("reading Marcus Bell's real 10-page PDF", () => {
  it("reads every page and finds exactly the two flagged results, with last year's values", async () => {
    const pages = await pagesOf("annual-health-check.pdf");
    const rows = readRows(pages);
    expect(pages).toHaveLength(10);
    expect(rows).toHaveLength(134);
    expect(linesThatMatter(rows)).toEqual([
      { page: 6, label: "eGFR (CKD-EPI 2021)", result: "54", flag: "Low", units: "mL/min/1.73m2", reference: "> 60", before: { date: "28 Nov 2025", result: "68" } },
      { page: 6, label: "LDL cholesterol (calculated)", result: "4.9", flag: "High", units: "mmol/L", reference: "< 3.5", before: { date: "28 Nov 2025", result: "3.9" } },
    ]);
  });

  it("follows what the PDF says: change a result in the text and the answer changes", async () => {
    const pages = await pagesOf("annual-health-check.pdf");
    const page6 = [...pages[5]];
    const i = page6.indexOf("eGFR (CKD-EPI 2021)");
    page6.splice(i + 1, 2, "75"); // a normal result, so the lab prints no flag
    const lines = linesThatMatter(readRows([...pages.slice(0, 5), page6, ...pages.slice(6)]));
    expect(lines.map((l) => l.label)).toEqual(["LDL cholesterol (calculated)"]);
  });
});

describe("it is not tuned to Marcus", () => {
  it("finds the flags in a different report the same way", async () => {
    const lines = linesThatMatter(readRows(await pagesOf("blood-panel.pdf")));
    expect(lines.map(({ label, result, flag }) => `${label} ${result} ${flag}`)).toEqual(["Ferritin 12 Low", "Transferrin saturation 14 Low", "HbA1c 48 High"]);
  });

  it("finds every numeric flag a person marked by hand in the report fixtures", async () => {
    for (const id of ["annual", "blood"]) {
      const report = reports.find((r) => r.id === id)!;
      const found = linesThatMatter(readRows(await pagesOf(report.file.replace("/reports/", ""))));
      for (const f of report.findings.filter((x) => x.flag)) {
        const hit = found.find((l) => l.label === f.anchor);
        expect(hit, `${id}: ${f.anchor}`).toBeDefined();
        expect(f.result.startsWith(hit!.result), `${id}: ${f.anchor} result`).toBe(true);
        expect(hit!.flag).toBe(f.flag);
      }
    }
  });
});

describe("where it stops", () => {
  it("reads nothing from written reports such as a skin biopsy, which have no table of numbers", async () => {
    expect(readRows(await pagesOf("skin-biopsy.pdf"))).toEqual([]);
  });

  it("does not flag word results such as Detected on the STI screen", async () => {
    const rows = readRows(await pagesOf("sti-screen.pdf"));
    expect(rows.length).toBeGreaterThan(0);
    expect(linesThatMatter(rows)).toEqual([]);
  });
});
