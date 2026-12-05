"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { ArrowRight, Check, MessageSquareText, PencilLine } from "lucide-react";

// Red means the lab flagged the result, green means no flag, violet means the report contradicts the clinician's note.
// Decisions show as a symbol, not a colour.
export type MarkState = "flag" | "normal" | "note";
export const markStates: Record<MarkState, { color: string; label: string }> = {
  flag: { color: "var(--mark-flag)", label: "Lab flag" },
  normal: { color: "var(--mark-normal)", label: "No lab flag" },
  note: { color: "var(--mark-note)", label: "Conflicts with your note" },
};
export const decisionMarks = { acknowledged: Check, "follow-up": ArrowRight, corrected: PencilLine } as const;
export const tint = (state: MarkState, pct: number) => `color-mix(in oklab, ${markStates[state].color} ${pct}%, transparent)`;

export type Mark = { id: string; anchor: string; lines: number; n: number; text: string; state: MarkState };
type Box = Mark & { left: number; top: number; width: number; height: number };
type Layout = { w: number; h: number; boxes: Box[] };

const PAGE_WIDTH = 595;
const badge = (row: number) => { const size = Math.min(20, Math.max(11, row)); return { width: size, height: size, fontSize: size * 0.55 }; };

type Props = {
  file: string;
  zoom: number;
  marks: readonly Mark[];
  activeId: string;
  decided: Partial<Record<string, keyof typeof decisionMarks>>;
  notes: Partial<Record<string, string>>;
  focusTick: number;
  onSelect: (id: string) => void;
  onPage: (page: number, total: number) => void;
};

export function PdfPages({ file, zoom, marks, activeId, decided, notes, focusTick, onSelect, onPage }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [layout, setLayout] = useState<Layout[]>([]);
  const [avail, setAvail] = useState(0);
  const scale = Math.max(0.4, (avail - 48) / PAGE_WIDTH) * zoom;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setAvail(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    let stale = false;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const loaded = await pdfjs.getDocument({ url: file }).promise;
      if (!stale) setDoc(loaded);
    })();
    return () => { stale = true; };
  }, [file]);

  useEffect(() => {
    if (!doc || !avail) return;
    let stale = false;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      const next: Layout[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale });
        const text = await page.getTextContent();
        const boxes: Box[] = [];
        for (const mark of marks) {
          const item = text.items.find((it) => "str" in it && it.str.trim() === mark.anchor);
          if (!item || !("transform" in item)) continue;
          const t = pdfjs.Util.transform(viewport.transform, item.transform);
          const size = Math.hypot(t[2], t[3]);
          boxes.push({ ...mark, left: 24 * scale, width: viewport.width - 48 * scale, top: t[5] - size * 0.95, height: size * 1.35 * mark.lines + (mark.lines - 1) * size * 0.2 });
        }
        next.push({ w: viewport.width, h: viewport.height, boxes });
      }
      if (!stale) setLayout(next);
    })();
    return () => { stale = true; };
  }, [doc, scale, marks, avail]);

  useEffect(() => {
    if (!doc || !layout.length) return;
    const tasks: RenderTask[] = [];
    (async () => {
      const dpr = window.devicePixelRatio || 1;
      for (let i = 0; i < layout.length; i++) {
        const canvas = canvases.current[i];
        if (!canvas) continue;
        const page = await doc.getPage(i + 1);
        const viewport = page.getViewport({ scale });
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        const task = page.render({ canvas, viewport, transform: [dpr, 0, 0, dpr, 0, 0] });
        tasks.push(task);
        await task.promise.catch(() => undefined);
      }
    })();
    return () => tasks.forEach((task) => task.cancel());
  }, [doc, layout, scale]);

  useEffect(() => {
    const el = box.current;
    const mark = el?.querySelector<HTMLElement>(`[data-mark="${activeId}"]`);
    if (!el || !mark) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = mark.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - el.clientHeight / 3;
    el.scrollTo({ top, behavior: calm ? "auto" : "smooth" });
  }, [layout, activeId, focusTick]);

  const reportPage = useCallback(() => {
    const el = box.current;
    if (!el || !doc) return;
    const pages = [...el.querySelectorAll<HTMLElement>("[data-page]")];
    const line = el.getBoundingClientRect().top + el.clientHeight / 3;
    const current = pages.filter((p) => p.getBoundingClientRect().top <= line).length;
    onPage(Math.max(1, current), doc.numPages);
  }, [doc, onPage]);

  useEffect(reportPage, [layout, reportPage]);

  return (
    <div ref={box} aria-label={`${file.split("/").pop()} document`} role="document" onScroll={reportPage} className="h-full overflow-auto bg-neutral-200 p-4">
      <div className="mx-auto grid w-max gap-4">
        {layout.map((p, i) => {
          return (
          <div key={i} data-page className="relative bg-white shadow-md" style={{ width: p.w, height: p.h }}>
            <canvas ref={(c) => { canvases.current[i] = c; }} style={{ width: p.w, height: p.h }} />
            {p.boxes.map((b) => {
              const state = b.state;
              const choice = decided[b.id];
              const on = activeId === b.id;
              const Icon = choice ? decisionMarks[choice] : null;
              return (
              <button key={b.id} type="button" data-mark={b.id} data-state={state} aria-label={`Highlight ${b.n}: ${b.text}${choice ? ` Decided: ${choice}.` : ""}`} onClick={() => onSelect(b.id)} className="absolute rounded-[3px] transition-none" style={{ left: b.left, top: b.top, width: b.width, height: b.height, background: on ? tint(state, 22) : "transparent", borderLeft: `3px solid ${markStates[state].color}`, boxShadow: on ? `0 0 0 1.5px ${markStates[state].color}` : undefined }}>
                <span className={`absolute top-1/2 grid -translate-y-1/2 place-items-center rounded-full font-semibold ${choice ? "text-white" : "bg-white text-[#1D1A17]"}`} style={{ ...badge(b.height), left: -badge(b.height).width - 3, background: choice ? markStates[state].color : undefined, boxShadow: `0 0 0 ${on ? 2 : 1.5}px ${markStates[state].color}` }}>{Icon ? <Icon aria-hidden className="size-[65%]" strokeWidth={3} /> : b.n}</span>
              </button>
              );
            })}
            {p.boxes.filter((b) => notes[b.id]).map((b) => {
              const color = markStates[b.state].color;
              const label = `Note on highlight ${b.n}: ${notes[b.id]}`;
              if (b.id !== activeId) {
                // Other notes fold to an icon at the end of their highlight so they never cover the report.
                return (
                  <button key={b.id} type="button" aria-label={label} title={notes[b.id]} onClick={() => onSelect(b.id)} className="absolute z-10 grid -translate-y-1/2 place-items-center rounded-full bg-white transition-none focus-visible:outline-2 focus-visible:outline-ring" style={{ ...badge(b.height), top: b.top + b.height / 2, left: b.left + b.width + 3, color, boxShadow: `0 0 0 1.5px ${color}` }}>
                    <MessageSquareText aria-hidden className="size-[65%]" strokeWidth={2.5} />
                  </button>
                );
              }
              const Icon = decided[b.id] ? decisionMarks[decided[b.id]!] : MessageSquareText;
              // The note being written opens under the right end of its highlight.
              return (
                <div key={b.id} role="note" aria-label={label} className="absolute z-10 flex items-start gap-1.5 rounded-md bg-white px-2 py-1.5 text-xs leading-snug text-[#1D1A17] shadow-md" style={{ top: b.top + b.height + 4, right: 24 * scale, width: Math.min(260, p.w * 0.45), border: `1px solid ${tint(b.state, 45)}` }}>
                  <Icon aria-hidden className="mt-px size-3.5 shrink-0" strokeWidth={2.5} style={{ color }} />
                  <span className="line-clamp-4 whitespace-pre-line">{notes[b.id]}</span>
                </div>
              );
            })}
          </div>
          );
        })}
      </div>
    </div>
  );
}
