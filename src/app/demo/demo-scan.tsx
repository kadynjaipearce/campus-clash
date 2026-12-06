"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, RotateCcw, ScanLine, UserRound } from "lucide-react";
import { linesThatMatter, readRows, type LabRow } from "@/lib/lab-rows";
import { patientFor } from "../patient-fixtures";
import { clinicalNotes, noteChecks } from "../note-checks";
import { reports } from "../report-fixtures";
import { setReview } from "../review-store";

// Marcus Bell's annual health check: the example from the pitch video.
const report = reports.find((r) => r.id === "annual")!;
const patient = patientFor(report.id);
// The reading is real and finishes at once; the scan is paced so an audience can follow it:
// each page is swept, then held while its findings light up on their rows.
const SWEEP_MS = 700;
const HOLD_MS = 1400;
const NEXT_MS = 150;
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
const tones: Record<Tone, { color: string; label: string; one: string; many: string }> = {
  flag: { color: "var(--mark-flag)", label: "flagged", one: "lab flag", many: "lab flags" },
  normal: { color: "var(--mark-normal)", label: "normal", one: "normal", many: "normal" },
  note: { color: "var(--mark-note)", label: "note conflict", one: "note conflict", many: "note conflicts" },
};
type Found = { id: string; label: string; page: number; tone: Tone; title: string; status: string; detail: string; means?: string; source: string };
// "< 2.5" reads as "under 2.5", "50 - 150" as "between 50 and 150".
const within = (reference: string) => reference.startsWith("<") ? `under ${reference.slice(1).trim()}` : reference.startsWith(">") ? `over ${reference.slice(1).trim()}` : `between ${reference.replace(" - ", " and ")}`;
const sourceOf = (r: LabRow) => `On the report: ${r.label}, ${r.result} ${r.units}, range ${r.reference}, page ${r.page}`;

// Everything the scan reports, in page order. Values come from the PDF; only the plain-English wording is written by hand.
function findingsFrom(rows: readonly LabRow[]): Found[] {
  const flags = linesThatMatter(rows).map((l): Found => ({
    id: l.label, label: l.label, page: l.page, tone: "flag", title: plainTests[l.label]?.name ?? l.label, status: l.flag ?? "",
    detail: l.before ? `${trend(l.result, l.before.result)} from ${l.before.result} to ${l.result} since ${l.before.date}.` : `${l.result} ${l.units}.`,
    means: plainTests[l.label]?.means, source: sourceOf(l),
  }));
  const normals = report.findings.filter((f) => !f.flag).flatMap((f): Found[] => {
    const r = rows.find((x) => x.label === f.anchor && !x.flag);
    return r ? [{ id: r.label, label: r.label, page: r.page, tone: "normal", title: plainTests[r.label]?.name ?? f.name, status: "Normal", detail: `${r.result}, inside the healthy range (${within(r.reference)}).`, means: plainTests[r.label]?.means, source: sourceOf(r) }] : [];
  });
  const notes = (noteChecks[report.id] ?? []).flatMap((n): Found[] => {
    const r = rows.find((x) => x.label === n.anchor);
    const past = rows.filter((x) => x.label.startsWith("HbA1c, ")).map((x) => x.result);
    return r ? [{ id: n.id, label: r.label, page: r.page, tone: "note", title: plainTests[r.label]?.name ?? n.name, status: "Note conflict", detail: `The notes say "${n.claim}" His blood sugar test is ${r.result}, inside the healthy range (${within(r.reference)})${past.length ? `, and was ${past.join(", ")} in earlier years` : ""}.`, means: plainTests[r.label]?.means, source: sourceOf(r) }] : [];
  });
  const rank: Record<Tone, number> = { note: 0, flag: 1, normal: 2 };
  return [...flags, ...normals, ...notes].toSorted((a, b) => a.page - b.page || rank[a.tone] - rank[b.tone]);
}
const BIG_W = 460;
const THUMB_W = 56;
// A text item and where pdf.js placed it, in PDF units from the bottom left of the page.
type Item = { str: string; y: number; h: number };
type PageText = { height: number; items: Item[] };

export function DemoScan() {
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [pages, setPages] = useState<PageText[]>([]);
  const [rows, setRows] = useState<LabRow[]>([]);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState<"patient" | "scan">("patient");
  // Pages fully read, and whether the page after them has been swept and is showing its findings.
  const [scanned, setScanned] = useState(0);
  const [swept, setSwept] = useState(false);
  // After the scan, the page the presenter clicked to look at again.
  const [viewing, setViewing] = useState<number>();
  const big = useRef<HTMLCanvasElement>(null);
  const thumbs = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    let stale = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const loaded = await pdfjs.getDocument({ url: report.file }).promise;
        const read: PageText[] = [];
        for (let i = 1; i <= loaded.numPages; i++) {
          const page = await loaded.getPage(i);
          const text = await page.getTextContent();
          read.push({
            height: page.getViewport({ scale: 1 }).height,
            items: text.items.flatMap((it) => ("str" in it && it.str.trim() ? [{ str: it.str.trim(), y: it.transform[5], h: it.height || Math.abs(it.transform[3]) }] : [])),
          });
        }
        if (stale) return;
        setPages(read);
        setRows(readRows(read.map((p) => p.items.map((it) => it.str))));
        setDoc(loaded);
      } catch (error) {
        console.error("demo: could not read the report", error);
        if (!stale) setFailed(true);
      }
    })();
    return () => { stale = true; };
  }, []);

  const total = doc?.numPages ?? 10;
  const readTo = Math.min(total, scanned + (swept ? 1 : 0));
  const done = Boolean(doc) && readTo >= total;
  const found = findingsFrom(rows);
  // A finished scan rests on the first page the lab flagged, not the last page read.
  const cursor = done ? (viewing ?? found.find((x) => x.tone === "flag")?.page ?? total) : Math.min(scanned + 1, total);
  const holdHere = found.some((x) => x.page === scanned + 1);

  useEffect(() => {
    if (!doc || step !== "scan" || done) return;
    // With reduced motion the whole report counts as read at once.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => {
      if (reduced) { setScanned(total - 1); setSwept(true); }
      else if (!swept) setSwept(true);
      else { setScanned((n) => n + 1); setSwept(false); }
    }, reduced ? 0 : !swept ? SWEEP_MS : holdHere ? HOLD_MS : NEXT_MS);
    return () => clearTimeout(timer);
  }, [doc, step, done, swept, holdHere, total]);

  // The large page: drawn off screen first so the switch between pages does not flash.
  useEffect(() => {
    const canvas = big.current;
    if (!doc || step !== "scan" || !canvas) return;
    let task: RenderTask | undefined;
    let stale = false;
    (async () => {
      const page = await doc.getPage(cursor);
      if (stale) return;
      const dpr = window.devicePixelRatio || 1;
      const viewport = page.getViewport({ scale: (BIG_W * dpr) / page.getViewport({ scale: 1 }).width });
      const off = document.createElement("canvas");
      off.width = Math.floor(viewport.width);
      off.height = Math.floor(viewport.height);
      task = page.render({ canvas: off, viewport });
      try { await task.promise; } catch { return; }
      if (stale) return;
      canvas.width = off.width;
      canvas.height = off.height;
      canvas.getContext("2d")?.drawImage(off, 0, 0);
    })();
    return () => { stale = true; task?.cancel(); };
  }, [doc, step, cursor]);

  useEffect(() => {
    if (!doc || step !== "scan") return;
    (async () => {
      const dpr = window.devicePixelRatio || 1;
      for (let i = 0; i < doc.numPages; i++) {
        const canvas = thumbs.current[i];
        if (!canvas) continue;
        const page = await doc.getPage(i + 1);
        const viewport = page.getViewport({ scale: (THUMB_W * 2 * dpr) / page.getViewport({ scale: 1 }).width });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvas, viewport }).promise;
      }
    })();
  }, [doc, step]);

  // Each run starts Marcus's review fresh, so a rehearsal does not leave it signed off.
  const scan = () => {
    setReview((s) => ({
      decisions: Object.fromEntries(Object.entries(s.decisions).filter(([k]) => !k.startsWith(`${report.id}:`))),
      signed: { ...s.signed, [report.id]: undefined },
      notes: { ...s.notes, [report.id]: undefined },
    }));
    setScanned(0);
    setSwept(false);
    setViewing(undefined);
    setStep("scan");
  };

  const shown = found.filter((x) => x.page <= readTo);
  const values = rows.filter((r) => r.page <= readTo).length;
  // A page takes the colour of its most pressing finding: a lab flag, then a note conflict, then normal.
  const toneOfPage = (n: number) => (["flag", "note", "normal"] as const).find((t) => shown.some((x) => x.page === n && x.tone === t));
  const page = pages[cursor - 1];
  const bands = readTo >= cursor && page
    ? found.filter((x) => x.page === cursor).flatMap((x) => {
      const it = page.items.find((i) => i.str === x.label);
      return it ? [{ x, top: ((page.height - it.y - it.h * 1.35) / page.height) * 100, height: ((it.h * 1.9) / page.height) * 100 }] : [];
    })
    : [];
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
  const status = done ? "Read every page." : `Reading page ${cursor} of ${total}…`;
  const Dot = ({ tone }: { tone: Tone }) => <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: tones[tone].color }} />;
  const steps = [["patient", "Patient"], ["scan", "Scan the report"], ["review", "Review"]] as const;

  return (
    <div className="grid gap-5">
      <ol aria-label="Demo steps" className="flex flex-wrap items-center gap-1.5 text-sm">
        {steps.map(([id, label], i) => {
          const current = id === step;
          const pill = `inline-flex h-9 items-center gap-2 rounded-full px-3.5 ${current ? "bg-muted font-medium text-foreground" : "text-muted-foreground"}`;
          const inner = <><span className={`grid size-5 place-items-center rounded-full text-xs ${current ? "bg-primary text-primary-foreground" : "border"}`}>{i + 1}</span>{label}</>;
          return (
            <li key={id} className="flex items-center gap-1.5">
              {i > 0 ? <span aria-hidden className="h-px w-6 bg-border" /> : null}
              {id === "patient" && step === "scan" ? <button type="button" onClick={() => setStep("patient")} className={`${pill} hover:text-foreground`}>{inner}</button>
                : id === "review" && done && step === "scan" ? <Link href={`/review?report=${report.id}`} className={`${pill} hover:text-foreground`}>{inner}</Link>
                : <span aria-current={current ? "step" : undefined} className={pill}>{inner}</span>}
            </li>
          );
        })}
      </ol>

      {step === "patient" ? (
        <Card className="mx-auto w-full max-w-3xl">
          <CardContent className="grid gap-6">
            <div className="flex items-center gap-4">
              <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--brand)_10%,transparent)]"><UserRound className="size-7 text-[var(--brand)]" /></span>
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{patient?.name ?? report.patient}</h2>
                <p className="text-muted-foreground">{patient ? `${patient.sex}, ${patient.age}` : ""} · {report.title}, {total}-page lab report</p>
              </div>
            </div>
            <dl className="grid gap-5 sm:grid-cols-3">
              {[["Why it was ordered", plainContext.why], [`Last check-up, ${report.previousVisit.date}`, plainContext.last], ["Tests ordered", plainContext.tests]].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm font-medium text-muted-foreground">{k}</dt>
                  <dd className="mt-1 leading-relaxed">{v}</dd>
                </div>
              ))}
            </dl>
            {clinicalNotes[report.id] ? (
              <div className="rounded-xl bg-muted/60 px-4 py-3">
                <p className="text-sm font-medium text-muted-foreground">The GP&apos;s note from his visit</p>
                <p className="mt-1">{clinicalNotes[report.id]}</p>
              </div>
            ) : null}
            <div className="grid gap-2">
              <button type="button" onClick={scan} disabled={!doc} className={buttonVariants({ className: "h-12 gap-2 text-base" })}>
                <ScanLine className="size-5" />{failed ? "Could not open the report" : doc ? "Scan the report" : "Opening the report…"}
              </button>
              <p className="text-center text-sm text-muted-foreground">RedReports reads all {total} pages and checks them against his visit and notes.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[460px_minmax(0,1fr)]">
          <section aria-label="The lab report" className="grid gap-3 lg:sticky lg:top-4">
            <div className="relative overflow-hidden rounded-lg border bg-white shadow-sm">
              <canvas ref={big} aria-label={`Page ${cursor} of the lab report`} className="block aspect-[1/1.414] w-full" />
              {!done && !swept ? <div key={cursor} aria-hidden className="scan-sweep absolute inset-0 border-b-2 border-[var(--brand)] bg-gradient-to-b from-transparent to-[color-mix(in_oklab,var(--brand)_14%,transparent)]" style={{ animationDuration: `${SWEEP_MS}ms` }} /> : null}
              {bands.map(({ x, top, height }) => (
                <div key={x.id} aria-hidden className="demo-pop absolute inset-x-[4%] rounded-sm border-2" style={{ top: `${top}%`, height: `${height}%`, borderColor: tones[x.tone].color, background: `color-mix(in oklab, ${tones[x.tone].color} 12%, transparent)` }} />
              ))}
            </div>
            <ol aria-label="Report pages" className="grid grid-cols-10 gap-1.5">
              {Array.from({ length: total }, (_, i) => {
                const n = i + 1;
                const tone = n <= readTo ? toneOfPage(n) : undefined;
                const thumb = (
                  <span className={`block overflow-hidden rounded-sm border bg-white transition-opacity ${n === cursor ? "ring-2 ring-foreground/70" : ""} ${n > readTo ? "opacity-40" : ""}`} style={tone ? { boxShadow: `0 0 0 2px ${tones[tone].color}` } : undefined}>
                    <canvas ref={(el) => { thumbs.current[i] = el; }} className="block aspect-[1/1.414] w-full" />
                  </span>
                );
                return (
                  <li key={n} className="grid gap-1 text-center text-[11px] text-muted-foreground">
                    {done ? <button type="button" aria-label={`Show page ${n}`} onClick={() => setViewing(n)} className="rounded-sm">{thumb}</button> : thumb}
                    <span className="sr-only">Page {n}{tone ? ` · ${tones[tone].label}` : ""}</span>
                    <span aria-hidden className="tabular-nums" style={tone ? { color: tones[tone].color, fontWeight: 600 } : undefined}>{n}</span>
                  </li>
                );
              })}
            </ol>
          </section>

          <section aria-label="Findings" className="grid content-start gap-4">
            <div>
              <p aria-live="polite" className="font-medium">{status}</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full origin-left rounded-full bg-[var(--brand)] transition-transform duration-300" style={{ transform: `scaleX(${readTo / total})` }} />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground tabular-nums">{readTo} of {total} pages · {values} values read</p>
                <ul aria-label="Counts" className="flex flex-wrap gap-1.5">
                  {(Object.keys(tones) as Tone[]).map((t) => (
                    <li key={t} className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium">
                      <span aria-hidden className="size-2 rounded-full" style={{ background: tones[t].color }} />
                      {((n) => <><span className="tabular-nums">{n}</span> {n === 1 ? tones[t].one : tones[t].many}</>)(shown.filter((x) => x.tone === t).length)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {done ? (
              <div className="demo-pop grid gap-3 rounded-xl border bg-card p-4">
                <h3 className="text-lg font-semibold">What the doctor now knows</h3>
                <ul aria-label="What the doctor now knows" className="grid gap-2">
                  {knows.map((k) => <li key={k.text} className="flex gap-2.5"><Dot tone={k.tone} />{k.text}</li>)}
                </ul>
                <div className="flex gap-2 pt-1">
                  <Link href={`/review?report=${report.id}`} className={buttonVariants({ className: "h-11 flex-1 gap-2" })}>Open the review<ArrowRight className="size-4" /></Link>
                  <button type="button" onClick={scan} className={buttonVariants({ variant: "outline", className: "h-11 gap-2" })}><RotateCcw className="size-4" />Scan again</button>
                </div>
              </div>
            ) : null}

            <div>
              <h3 className="text-sm font-semibold">Found in the report</h3>
              <ul aria-label="Found in the report" className="mt-2 grid gap-2">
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
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
