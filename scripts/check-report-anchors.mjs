// Checks that every finding anchor in report-fixtures.ts matches exactly one PDF text item. Run: node scripts/check-report-anchors.mjs
import fs from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const src = fs.readFileSync("src/app/report-fixtures.ts", "utf8");
let failed = false;
for (const block of src.split(/\n  \{\n/).slice(1)) {
  const file = block.match(/file: "\/reports\/([^"]+)"/)?.[1];
  if (!file) continue;
  const anchors = [...block.matchAll(/anchor: "((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
  const pdf = await getDocument({ data: new Uint8Array(fs.readFileSync(`public/reports/${file}`)), verbosity: 0 }).promise;
  const items = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const { items: page } = await (await pdf.getPage(p)).getTextContent();
    for (const it of page) if ("str" in it) items.push({ page: p, str: it.str.trim() });
  }
  console.log(`${file} (${pdf.numPages} pages)`);
  for (const anchor of anchors) {
    const hits = items.filter((it) => it.str === anchor);
    const ok = hits.length === 1;
    if (!ok) failed = true;
    console.log(`  ${ok ? "ok  " : "FAIL"} page ${hits.map((h) => h.page).join(",") || "-"}: ${anchor}${ok ? "" : ` (${hits.length} matches)`}`);
  }
}
if (failed) process.exit(1);
