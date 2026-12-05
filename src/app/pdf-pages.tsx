"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";

export type Mark = { id: string; anchor: string; lines: number; n: number; text: string; flagged: boolean };
type Box = Mark & { left: number; top: number; width: number; height: number };
type Layout = { w: number; h: number; boxes: Box[] };

const PAGE_WIDTH = 595;
const badge = (row: number) => { const size = Math.min(20, Math.max(11, row)); return { width: size, height: size, fontSize: size * 0.55 }; };

type Props = {
  file: string;
  zoom: number;
  marks: readonly Mark[];
  activeId: string;
  focusTick: number;
  onSelect: (id: string) => void;
  onPage: (page: number, total: number) => void;
};

export function PdfPages({ file, zoom, marks, activeId, focusTick, onSelect, onPage }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [layout, setLayout] = useState<Layout[]>([]);
  const [avail, setAvail] = useState(0);
  const gutter = avail >= 640 ? 210 : 0;
  const scale = Math.max(0.4, (avail - gutter - 48) / PAGE_WIDTH) * zoom;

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
      <div className="mx-auto grid w-max gap-4" style={{ paddingRight: gutter }}>
        {layout.map((p, i) => (
          <div key={i} data-page className="relative bg-white shadow-md" style={{ width: p.w, height: p.h }}>
            <canvas ref={(c) => { canvases.current[i] = c; }} style={{ width: p.w, height: p.h }} />
            {p.boxes.map((b) => (
              <button key={b.id} type="button" data-mark={b.id} aria-label={`Highlight ${b.n}: ${b.text}`} onClick={() => onSelect(b.id)} className={`absolute rounded-[3px] transition-none ${activeId === b.id ? "bg-[var(--brand)]/15 ring-1 ring-[var(--brand)]" : "hover:bg-[var(--brand)]/10"}`} style={{ left: b.left, top: b.top, width: b.width, height: b.height }}>
                <span className={`absolute top-1/2 grid -translate-y-1/2 place-items-center rounded-full font-semibold ${activeId === b.id ? "bg-[#1D1A17] text-white" : "bg-white text-[#1D1A17] ring-1 ring-neutral-400"}`} style={{ ...badge(b.height), left: -badge(b.height).width - 3 }}>{b.n}</span>
              </button>
            ))}
            {gutter ? p.boxes.filter((b) => b.id === activeId).map((b) => (
              <div key={`${b.id}-note`} role="note" aria-label={`Comment ${b.n}`} className="absolute rounded-md border border-neutral-300 bg-white px-2.5 py-2 text-xs text-[#1D1A17]" style={{ left: p.w + 14, top: b.top - 6, width: gutter - 22 }}>
                <span className="font-semibold">{b.n}. </span>{b.text}
              </div>
            )) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
