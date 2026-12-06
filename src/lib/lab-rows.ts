// Reads result rows out of a lab report's text, as pdf.js returns it: one string per text item, page by page.
// A row is a label, a number, an optional lab flag, units and a reference range.
// shortcut: fits the table layout of our synthetic lab, a model or per-lab parser is needed for other formats.

export type LabRow = { page: number; label: string; result: string; flag?: string; units: string; reference: string };
export type LineThatMatters = LabRow & { before?: { date: string; result: string } };

const isNumber = (s: string) => /^-?\d[\d.]*$/.test(s);
// "< 3.5", "> 60", "135 - 145", or "4.8-10.8" as other labs print it.
const isReference = (s: string) => /^([<>]\s?\d|\d[\d.]*\s?-\s?\d)/.test(s);
// Earlier results are listed as "eGFR, 28 Nov 2025".
const dated = /^(.+), (\d{1,2} [A-Z][a-z]{2} \d{4})$/;

export function readRows(pages: readonly (readonly string[])[]): LabRow[] {
  const rows: LabRow[] = [];
  pages.forEach((items, index) => {
    const page = index + 1;
    for (let i = 0; i + 3 < items.length; i++) {
      const [label, result, third, fourth, fifth] = items.slice(i, i + 5);
      if (!isNumber(result)) continue;
      if (isReference(fourth)) rows.push({ page, label, result, units: third, reference: fourth });
      else if (fifth !== undefined && isReference(fifth)) rows.push({ page, label, result, flag: third, units: fourth, reference: fifth });
    }
  });
  return rows;
}

// Flagged results from this collection, each with the most recent earlier value of the same test.
export function linesThatMatter(rows: readonly LabRow[]): LineThatMatters[] {
  const earlier = rows.flatMap((r) => {
    const m = dated.exec(r.label);
    return m ? [{ test: m[1], date: m[2], result: r.result }] : [];
  });
  return rows
    .filter((r) => r.flag && !dated.test(r.label))
    .map((r) => {
      const same = earlier.filter((e) => r.label.startsWith(e.test));
      const last = same.at(-1);
      return last ? { ...r, before: { date: last.date, result: last.result } } : r;
    });
}
