import fs from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// The same text extraction the /demo page does in the browser, run on a real PDF in public/reports.
export async function pagesOf(file: string): Promise<string[][]> {
  const pdf = await getDocument({ data: new Uint8Array(fs.readFileSync(`public/reports/${file}`)), verbosity: 0 }).promise;
  const pages: string[][] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const text = await (await pdf.getPage(p)).getTextContent();
    pages.push(text.items.flatMap((it) => ("str" in it && it.str.trim() ? [it.str.trim()] : [])));
  }
  return pages;
}
