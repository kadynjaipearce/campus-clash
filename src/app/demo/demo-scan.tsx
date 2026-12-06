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
  const knows = [
    egfr?.before ? `Kidney function dropped from ${egfr.before.result} to ${egfr.result} in a year, and his blood pressure tablet may be the cause.` : "",
    "His urine shows no kidney damage yet.",
    ldl?.before ? `Bad cholesterol rose from ${ldl.before.result} to ${ldl.result}, and with his dad's heart attack his heart risk needs working out.` : "",
    "His notes say he has diabetes, but his blood sugar has been normal for years, so the note needs correcting.",
    "Thyroid and vitamin D are normal, and nothing else on the 10 pages was flagged.",
  ].filter(Boolean);

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <Card className="self-start">
        <CardContent className="grid gap-5">
          <div className="flex items-center gap-4">
            <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--brand)_10%,transparent)]"><UserRound className="size-7 text-[var(--brand)]" /></span>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">{patient?.name ?? report.patient}</h2>
              <p className="text-sm text-muted-foreground">{patient ? `${patient.sex}, ${patient.age}` : ""} · {report.title} · {report.order}</p>
            </div>
          </div>

          <div className="grid gap-2 text-sm">
            <p><span className="text-muted-foreground">Why it was ordered:</span> {plainContext.why}</p>
            <p><span className="text-muted-foreground">Last check-up, {report.previousVisit.date}:</span> {plainContext.last}</p>
            <p><span className="text-muted-foreground">Tests ordered:</span> {plainContext.tests}</p>
          </div>

          {playing ? (
            <>
              <p aria-live="polite" className="text-sm font-medium">{done ? "Read every page." : `Reading page ${scanned + 1} of ${total}…`}</p>
              <dl className="grid grid-cols-2 gap-3 text-center">
                {[["Pages read", `${Math.min(scanned, total)}/${total}`], ["Values read", String(read.length)]].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-muted/60 px-2 py-3">
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="text-xl font-semibold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {(Object.keys(tones) as Tone[]).map((t) => (
                  <div key={t} className="rounded-lg border px-1 py-2">
                    <dt className="text-xs font-medium" style={{ color: tones[t].color }}>{tones[t].count}</dt>
                    <dd className="text-lg font-semibold tabular-nums">{shown.filter((x) => x.tone === t).length}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <button type="button" onClick={play} disabled={!doc} className={buttonVariants({ className: "h-11 gap-2" })}>
              <Play className="size-4" />{failed ? "Could not open the report" : doc ? "Play" : "Opening the report…"}
            </button>
          )}

          {done ? (
            <div className="grid gap-3">
              <h3 className="text-sm font-semibold">What the doctor now knows</h3>
              <ul aria-label="What the doctor now knows" className="grid list-disc gap-1.5 pl-5 text-sm">
                {knows.map((k) => <li key={k}>{k}</li>)}
              </ul>
              <Link href={`/review?report=${report.id}`} className={buttonVariants({ className: "h-11" })}>Open the review</Link>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <section aria-label="The lab report">
        <p className="text-sm text-muted-foreground">{total} pages from the lab</p>
        <ol aria-label="Report pages" className="mt-2 grid content-start grid-cols-2 gap-3 self-start sm:grid-cols-5">
          {Array.from({ length: total }, (_, i) => {
            const n = i + 1;
            const active = playing && Boolean(doc) && n === scanned + 1;
            const finished = playing && n <= scanned;
            const tone = finished ? toneOfPage(n) : undefined;
            return (
              <li key={n} className="grid gap-1 text-xs text-muted-foreground">
                <div className="relative overflow-hidden rounded-md border bg-white" style={tone ? { boxShadow: `0 0 0 2px ${tones[tone].color}` } : undefined}>
                  {doc ? <canvas ref={(el) => { canvases.current[i] = el; }} className={`block w-full transition-opacity ${finished && !tone ? "opacity-40" : ""}`} /> : <Skeleton className="aspect-[1/1.414] w-full rounded-none" />}
                  {active ? <div aria-hidden className="scan-sweep absolute inset-0 border-b-2 border-[var(--brand)] bg-gradient-to-b from-transparent to-[color-mix(in_oklab,var(--brand)_18%,transparent)]" style={{ animationDuration: `${PAGE_MS}ms` }} /> : null}
                </div>
                <span>Page {n}{tone ? <span className="font-medium" style={{ color: tones[tone].color }}> · {tones[tone].label}</span> : null}</span>
              </li>
            );
          })}
        </ol>

        {playing ? (
          <ul aria-label="Found in the report" className="mt-5 grid gap-3 sm:grid-cols-2">
            {shown.map((x) => (
              <li key={x.id} className="demo-pop grid content-start gap-1 rounded-xl border bg-card px-4 py-3 text-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{x.title}</span>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium" style={{ color: tones[x.tone].color, background: `color-mix(in oklab, ${tones[x.tone].color} 10%, transparent)` }}>{x.status}</span>
                </div>
                <p>{x.detail}</p>
                {x.means ? <p className="text-muted-foreground">{x.means}</p> : null}
                <p className="text-xs text-muted-foreground">{x.source}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
