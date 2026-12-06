"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Play, UserRound } from "lucide-react";
import { linesThatMatter, readRows, type LabRow } from "@/lib/lab-rows";
import { patientFor } from "../patient-fixtures";
import { noteChecks } from "../note-checks";
import { reports } from "../report-fixtures";
import { setReview } from "../review-store";

// Marcus Bell's annual health check: the example from the pitch video.
const report = reports.find((r) => r.id === "annual")!;
const patient = patientFor(report.id);
// The reading is real and finishes at once; the scan is paced so an audience can follow it.
const PAGE_MS = 450;
// shortcut: plain-English copy for the pitch example, written by hand for an audience of non-doctors.
const plainContext = {
  why: "His yearly check-up. He takes tablets for high blood pressure, used to smoke, and his dad had a heart attack at 61.",
  last: "Blood pressure under control. Kidney function 68 and bad cholesterol 3.9, so he was told to change his diet and come back in a year.",
  tests: "Kidney function, cholesterol, thyroid and vitamin D.",
};
const plainTests: Partial<Record<string, { name: string; means: string }>> = {
  "eGFR (CKD-EPI 2021)": { name: "Kidney function", means: "How well his kidneys clean his blood. Lower is worse, and his blood pressure tablet can affect the kidneys." },
  "LDL cholesterol (calculated)": { name: "Bad cholesterol", means: "The kind that clogs arteries. With his dad's heart attack, high cholesterol matters more for him." },
  "Albumin to creatinine ratio": { name: "Kidney leak test", means: "Checks for protein leaking into his urine. Normal, so the kidney drop is not causing damage yet." },
  "25-hydroxy vitamin D": { name: "Vitamin D", means: "Enough vitamin D for healthy bones and muscles." },
  "Thyroid stimulating hormone": { name: "Thyroid", means: "Normal, so his thyroid is not behind the other results." },
  "Glycated haemoglobin": { name: "Diabetes in his notes", means: "A wrong diabetes label changes how his heart risk is worked out, so the note needs checking." },
};
const trend = (now: string, before: string) => (Number(now) < Number(before) ? "Down" : "Up");

type Tone = "flag" | "normal" | "note";
const tones: Record<Tone, { color: string; label: string; count: string }> = {
  flag: { color: "var(--mark-flag)", label: "flagged", count: "Lab flags" },
  normal: { color: "var(--mark-normal)", label: "normal", count: "Normal" },
  note: { color: "var(--mark-note)", label: "note conflict", count: "Note conflicts" },
};
type Found = { id: string; page: number; tone: Tone; title: string; status: string; detail: string; means?: string; source: string };
// "< 2.5" reads as "under 2.5", "50 - 150" as "between 50 and 150".
const within = (reference: string) => reference.startsWith("<") ? `under ${reference.slice(1).trim()}` : reference.startsWith(">") ? `over ${reference.slice(1).trim()}` : `between ${reference.replace(" - ", " and ")}`;
const sourceOf = (r: LabRow) => `On the report: ${r.label}, ${r.result} ${r.units}, range ${r.reference}, page ${r.page}`;

// Everything the scan reports, in page order. Values come from the PDF; only the plain-English wording is written by hand.
function findingsFrom(rows: readonly LabRow[]): Found[] {
  const flags = linesThatMatter(rows).map((l): Found => ({
    id: l.label, page: l.page, tone: "flag", title: plainTests[l.label]?.name ?? l.label, status: l.flag ?? "",
    detail: l.before ? `${trend(l.result, l.before.result)} from ${l.before.result} to ${l.result} since ${l.before.date}.` : `${l.result} ${l.units}.`,
    means: plainTests[l.label]?.means, source: sourceOf(l),
  }));
  const normals = report.findings.filter((f) => !f.flag).flatMap((f): Found[] => {
    const r = rows.find((x) => x.label === f.anchor && !x.flag);
    return r ? [{ id: r.label, page: r.page, tone: "normal", title: plainTests[r.label]?.name ?? f.name, status: "Normal", detail: `${r.result}, inside the healthy range (${within(r.reference)}).`, means: plainTests[r.label]?.means, source: sourceOf(r) }] : [];
  });
  const notes = (noteChecks[report.id] ?? []).flatMap((n): Found[] => {
    const r = rows.find((x) => x.label === n.anchor);
    const past = rows.filter((x) => x.label.startsWith("HbA1c, ")).map((x) => x.result);
    return r ? [{ id: n.id, page: r.page, tone: "note", title: plainTests[r.label]?.name ?? n.name, status: "Note conflict", detail: `The notes say "${n.claim}" His blood sugar test is ${r.result}, inside the healthy range (${within(r.reference)})${past.length ? `, and was ${past.join(", ")} in earlier years` : ""}.`, means: plainTests[r.label]?.means, source: sourceOf(r) }] : [];
  });
  const rank: Record<Tone, number> = { note: 0, flag: 1, normal: 2 };
  return [...flags, ...normals, ...notes].toSorted((a, b) => a.page - b.page || rank[a.tone] - rank[b.tone]);
}
const THUMB_W = 104;

export function DemoScan() {
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [rows, setRows] = useState<LabRow[]>([]);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [scanned, setScanned] = useState(0);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    let stale = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const loaded = await pdfjs.getDocument({ url: report.file }).promise;
        const pages: string[][] = [];
        for (let i = 1; i <= loaded.numPages; i++) {
          const text = await (await loaded.getPage(i)).getTextContent();
          pages.push(text.items.flatMap((it) => ("str" in it && it.str.trim() ? [it.str.trim()] : [])));
        }
        if (stale) return;
        setRows(readRows(pages));
        setDoc(loaded);
      } catch (error) {
        console.error("demo: could not read the report", error);
        if (!stale) setFailed(true);
      }
    })();
    return () => { stale = true; };
  }, []);

  useEffect(() => {
    if (!doc) return;
    (async () => {
      const dpr = window.devicePixelRatio || 1;
      for (let i = 0; i < doc.numPages; i++) {
        const canvas = canvases.current[i];
        if (!canvas) continue;
        const page = await doc.getPage(i + 1);
        const viewport = page.getViewport({ scale: (THUMB_W * dpr) / page.getViewport({ scale: 1 }).width });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvas, viewport }).promise;
      }
    })();
  }, [doc]);

  useEffect(() => {
    if (!doc || !playing) return;
    // With reduced motion every page counts as read on the first tick.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setInterval(() => setScanned((n) => (reduced ? doc.numPages : Math.min(n + 1, doc.numPages))), reduced ? 0 : PAGE_MS);
    return () => clearInterval(timer);
  }, [doc, playing]);

  // Each run starts Marcus's review fresh, so a rehearsal does not leave it signed off.
  const play = () => {
    setReview((s) => ({
      decisions: Object.fromEntries(Object.entries(s.decisions).filter(([k]) => !k.startsWith(`${report.id}:`))),
      signed: { ...s.signed, [report.id]: undefined },
      notes: { ...s.notes, [report.id]: undefined },
    }));
    setScanned(0);
    setPlaying(true);
  };

  const total = doc?.numPages ?? 10;
  const done = Boolean(doc) && scanned >= total;
  const read = rows.filter((r) => r.page <= scanned);
  const found = findingsFrom(rows);
  const shown = found.filter((x) => x.page <= scanned);
  // A page takes the colour of its most pressing finding: a lab flag, then a note conflict, then normal.
  const toneOfPage = (n: number) => (["flag", "note", "normal"] as const).find((t) => shown.some((x) => x.page === n && x.tone === t));
  const flagged = linesThatMatter(rows);
  const egfr = flagged.find((x) => x.label.startsWith("eGFR"));
  const ldl = flagged.find((x) => x.label.startsWith("LDL"));
  const knows = ([
    { tone: "flag", text: egfr?.before ? `Kidney function dropped from ${egfr.before.result} to ${egfr.result} in a year, and his blood pressure tablet may be the cause.` : "" },
    { tone: "normal", text: "His urine shows no kidney damage yet." },
    { tone: "flag", text: ldl?.before ? `Bad cholesterol rose from ${ldl.before.result} to ${ldl.result}, and with his dad's heart attack his heart risk needs working out.` : "" },
    { tone: "note", text: "His notes say he has diabetes, but his blood sugar has been normal for years, so the note needs correcting." },
    { tone: "normal", text: "Thyroid and vitamin D are normal, and nothing else on the 10 pages was flagged." },
  ] satisfies { tone: Tone; text: string }[]).filter((k) => k.text);
  const status = failed ? "Could not open the report" : !doc ? "Opening the report…" : !playing ? "Ready to read" : done ? `Read ${total} pages and ${read.length} values` : `Reading page ${scanned + 1} of ${total}…`;
  const Dot = ({ tone }: { tone: Tone }) => <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: tones[tone].color }} />;

  return (
    <div className="grid gap-5">
      <Card>
        <CardContent className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
            <div className="flex items-center gap-3">
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--brand)_10%,transparent)]"><UserRound className="size-6 text-[var(--brand)]" /></span>
              <div className="whitespace-nowrap">
                <h2 className="text-xl font-semibold tracking-tight">{patient?.name ?? report.patient}</h2>
                <p className="text-sm text-muted-foreground">{patient ? `${patient.sex}, ${patient.age}` : ""} · {report.title}</p>
              </div>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-3 md:border-l md:pl-5">
              {[["Why it was ordered", plainContext.why], [`Last check-up, ${report.previousVisit.date}`, plainContext.last], ["Tests ordered", plainContext.tests]].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-medium text-muted-foreground">{k}</dt>
                  <dd className="mt-0.5 leading-snug">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid gap-3">
            {playing ? (
              <>
                <div>
                  <p aria-live="polite" className="text-sm font-medium">{done ? "Read every page." : status}</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full origin-left rounded-full bg-[var(--brand)] transition-transform duration-300" style={{ transform: `scaleX(${Math.min(scanned, total) / total})` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">{Math.min(scanned, total)} of {total} pages · {read.length} values read</p>
                </div>
                <ul aria-label="Counts" className="flex flex-wrap gap-1.5">
                  {(Object.keys(tones) as Tone[]).map((t) => (
                    <li key={t} className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium">
                      <span aria-hidden className="size-2 rounded-full" style={{ background: tones[t].color }} />
                      <span className="tabular-nums">{shown.filter((x) => x.tone === t).length}</span> {tones[t].count.toLowerCase()}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <button type="button" onClick={play} disabled={!doc} className={buttonVariants({ className: "h-12 gap-2 text-base" })}>
                  <Play className="size-4" />{doc ? "Play" : status}
                </button>
                <p className="text-center text-xs text-muted-foreground">RedReports reads all {total} pages against his visit.</p>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-label="The lab report" className="grid content-start gap-5">
          <div>
            <h3 className="text-sm font-semibold">Lab report <span className="font-normal text-muted-foreground">· {total} pages</span></h3>
            <ol aria-label="Report pages" className="mt-3 grid grid-cols-5 gap-2.5">
              {Array.from({ length: total }, (_, i) => {
                const n = i + 1;
                const active = playing && Boolean(doc) && n === scanned + 1;
                const finished = playing && n <= scanned;
                const tone = finished ? toneOfPage(n) : undefined;
                return (
                  <li key={n} className="grid gap-1 text-xs text-muted-foreground">
                    <div className={`relative overflow-hidden rounded-md border bg-white transition-transform duration-200 ${active ? "scale-[1.04] shadow-md" : ""}`} style={tone ? { boxShadow: `0 0 0 2px ${tones[tone].color}` } : undefined}>
                      {doc ? <canvas ref={(el) => { canvases.current[i] = el; }} className={`block w-full transition-opacity ${finished && !tone ? "opacity-40" : ""}`} /> : <Skeleton className="aspect-[1/1.414] w-full rounded-none" />}
                      {active ? <div aria-hidden className="scan-sweep absolute inset-0 border-b-2 border-[var(--brand)] bg-gradient-to-b from-transparent to-[color-mix(in_oklab,var(--brand)_18%,transparent)]" style={{ animationDuration: `${PAGE_MS}ms` }} /> : null}
                    </div>
                    <span className="leading-tight">Page {n}{tone ? <span className="font-medium" style={{ color: tones[tone].color }}> · {tones[tone].label}</span> : null}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          {done ? (
            <div className="demo-pop grid gap-3 rounded-xl bg-muted/60 p-4">
              <h3 className="font-semibold">What the doctor now knows</h3>
              <ul aria-label="What the doctor now knows" className="grid gap-2 text-sm">
                {knows.map((k) => <li key={k.text} className="flex gap-2.5"><Dot tone={k.tone} />{k.text}</li>)}
              </ul>
              <div className="flex gap-2 pt-1">
                <Link href={`/review?report=${report.id}`} className={buttonVariants({ className: "h-11 flex-1" })}>Open the review</Link>
                <button type="button" onClick={play} className={buttonVariants({ variant: "outline", className: "h-11" })}>Play again</button>
              </div>
            </div>
          ) : null}
        </section>

        <section aria-label="Findings" className="grid content-start">
          <h3 className="text-sm font-semibold">Found in the report</h3>
          {playing ? (
            <ul aria-label="Found in the report" className="mt-3 grid gap-2">
              {shown.map((x) => (
                <li key={x.id} className="demo-pop grid gap-0.5 rounded-xl border bg-card px-4 py-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold"><span aria-hidden className="size-2 rounded-full" style={{ background: tones[x.tone].color }} />{x.title}</span>
                    <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium" style={{ color: tones[x.tone].color, background: `color-mix(in oklab, ${tones[x.tone].color} 10%, transparent)` }}>{x.status}</span>
                  </div>
                  <p>{x.detail}</p>
                  {x.means ? <p className="text-xs text-muted-foreground">{x.means}</p> : null}
                  <p className="truncate text-xs text-muted-foreground/80" title={x.source}>{x.source}</p>
                </li>
              ))}
              {!done ? <li aria-hidden className="h-14 animate-pulse rounded-xl border border-dashed" /> : null}
            </ul>
          ) : (
            <p className="mt-3 rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">Press Play. Lab flags, normal results and notes that do not match the lab appear here as each page is read.</p>
          )}
        </section>
      </div>
    </div>
  );
}
