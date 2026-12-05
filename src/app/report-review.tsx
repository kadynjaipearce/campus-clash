"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize, Minimize, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PdfPages, type Mark } from "./pdf-pages";
import { reports, type Finding } from "./report-fixtures";

type Decision = "acknowledged" | "follow-up";
const btn = "h-auto min-h-11 whitespace-normal transition-none";
const label = "text-xs font-medium text-muted-foreground";

const marksByReport = new Map(reports.map((report) => [report.id, report.findings.map((f, i): Mark => ({
  id: f.id, anchor: f.anchor, lines: f.lines ?? 1, n: i + 1, flagged: Boolean(f.flag),
  text: f.flag ? `${f.name}: ${f.result}. Lab flag: ${f.flag}.` : `${f.name}: ${f.result}. No lab flag.`,
}))]));
const key = (reportId: string, findingId: string) => `${reportId}:${findingId}`;
type Decided = { choice: Decision; note: string };
const status = (f: Finding, d?: Decision) => d === "acknowledged" ? "Acknowledged" : d === "follow-up" ? "Marked for follow-up" : f.flag ? "Needs decision" : "Needs acknowledgement";

export function ReportReview() {
  const shell = useRef<HTMLElement>(null);
  const [reportId, setReportId] = useState(reports[0].id);
  const report = reports.find((r) => r.id === reportId) ?? reports[0];
  const [activeId, setActiveId] = useState((report.findings.find((f) => f.flag) ?? report.findings[0]).id);
  const [focusTick, setFocusTick] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pageInfo, setPageInfo] = useState({ page: 1, total: 1 });
  const [full, setFull] = useState(false);
  // shortcut: decisions and sign-offs reset on reload, persist when reviews need an audit trail.
  const [decisions, setDecisions] = useState<Partial<Record<string, Decided>>>({});
  const [drafts, setDrafts] = useState<Partial<Record<string, string>>>({});
  const [signed, setSigned] = useState<Partial<Record<string, true>>>({});

  const left = (r: (typeof reports)[number]) => r.findings.filter((f) => !decisions[key(r.id, f.id)]);
  const todo = left(report);
  const isSigned = Boolean(signed[report.id]);
  const unsigned = reports.filter((r) => !signed[r.id]).length;
  const index = Math.max(0, report.findings.findIndex((f) => f.id === activeId));
  const active = report.findings[index];
  const activeKey = key(report.id, active.id);
  const current = decisions[activeKey];
  const draft = drafts[activeKey] ?? current?.note ?? "";
  const needsNote = Boolean(active.flag) && !draft.trim();
  const onPage = useCallback((page: number, total: number) => setPageInfo({ page, total }), [setPageInfo]);

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === shell.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function select(id: string) {
    setActiveId(id);
    setFocusTick((n) => n + 1);
  }

  function openReport(id: string) {
    const next = reports.find((r) => r.id === id) ?? reports[0];
    setReportId(id);
    setActiveId((next.findings.find((f) => f.flag) ?? next.findings[0]).id);
    setPageInfo({ page: 1, total: 1 });
  }

  function decide(choice: Decision) {
    const next = { ...decisions, [activeKey]: { choice, note: draft.trim() } };
    setDecisions(next);
    const nextOpen = report.findings.find((x) => !next[key(report.id, x.id)]);
    if (nextOpen) select(nextOpen.id);
  }

  function signOff() {
    setSigned((s) => ({ ...s, [report.id]: true }));
    const next = reports.find((r) => r.id !== report.id && !signed[r.id]);
    if (next) openReport(next.id);
  }

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void shell.current?.requestFullscreen();
  }

  const go = (step: number) => select(report.findings[(index + step + report.findings.length) % report.findings.length].id);
  const pick = (choice: Decision) => (
    <Button type="button" className={btn} variant={choice === "acknowledged" ? "default" : "outline"} aria-pressed={current?.choice === choice} disabled={needsNote} onClick={() => decide(choice)}>
      {choice === "acknowledged" ? "Acknowledge" : "Needs follow-up"}
    </Button>
  );

  return (
    <section ref={shell} aria-labelledby="report-title" className="grid min-h-0 flex-1 bg-background lg:grid-cols-[15rem_minmax(0,1fr)_22rem]">
      <h2 id="report-title" className="sr-only">Reports</h2>

      <nav aria-label="Reports" className="min-w-0 overflow-auto border-b border-border p-3 lg:border-r lg:border-b-0">
        <p className={`${label} px-1 pb-2`}>{unsigned ? `Queue · ${unsigned} to sign off` : "Queue · all signed off"}</p>
        <ul className="flex gap-1 overflow-x-auto lg:grid">
          {reports.map((r) => {
            const done = r.findings.length - left(r).length;
            const locked = r.id !== report.id && !isSigned;
            return (
              <li key={r.id} className="min-w-44 lg:min-w-0">
                <Button type="button" variant={r.id === report.id ? "secondary" : "ghost"} aria-pressed={r.id === report.id} disabled={locked} className={`${btn} w-full flex-col items-stretch gap-1 px-3 py-2 text-start`} onClick={() => openReport(r.id)}>
                  <span className="flex justify-between gap-2"><span className="font-semibold">{r.title}</span><span className="text-xs font-normal tabular-nums text-muted-foreground">{signed[r.id] ? "Signed off" : `${done}/${r.findings.length}`}</span></span>
                  <span className="text-xs font-normal text-muted-foreground">{r.order} · {r.collected}</span>
                </Button>
              </li>
            );
          })}
        </ul>
        {!isSigned ? <p className="px-1 pt-3 text-xs text-muted-foreground">Sign off this report to open the next one.</p> : null}
      </nav>

      <div className="flex h-[80dvh] min-h-0 min-w-0 flex-col lg:h-auto">
        <div className="flex items-center gap-1 border-b border-border bg-card px-2">
          <p className="min-w-0 flex-1 truncate px-1 text-sm"><span className="font-semibold">{report.title}</span><span className="text-muted-foreground"> · Page {pageInfo.page} of {pageInfo.total}</span></p>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}><Minus /></Button>
          <span className="w-11 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))}><Plus /></Button>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label={full ? "Exit full screen" : "Full screen"} onClick={toggleFull}>{full ? <Minimize /> : <Maximize />}</Button>
        </div>
        <div className="min-h-0 flex-1">
          <PdfPages key={report.file} file={report.file} zoom={zoom} marks={marksByReport.get(report.id) ?? []} activeId={activeId} focusTick={focusTick} onSelect={select} onPage={onPage} />
        </div>
      </div>

      <aside aria-label="Review" className="flex min-h-0 min-w-0 flex-col border-t border-border lg:border-t-0 lg:border-l">
        <div className="flex items-center gap-1 border-b border-border px-2">
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Previous result" onClick={() => go(-1)}><ChevronLeft /></Button>
          <ol aria-label="Results" className="flex flex-1 gap-1">
            {report.findings.map((f, i) => {
              const done = Boolean(decisions[key(report.id, f.id)]);
              return (
                <li key={f.id} className="flex-1">
                  <button type="button" aria-current={activeId === f.id ? "step" : undefined} aria-label={`Result ${i + 1}: ${f.name}, ${status(f, decisions[key(report.id, f.id)]?.choice).toLowerCase()}`} onClick={() => select(f.id)} className="grid h-11 w-full items-center rounded-sm focus-visible:outline-2 focus-visible:outline-ring">
                    <span className={`h-1.5 rounded-full ${activeId === f.id ? "bg-foreground" : done ? "bg-primary" : "bg-border"}`} />
                  </button>
                </li>
              );
            })}
          </ol>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Next result" onClick={() => go(1)}><ChevronRight /></Button>
        </div>

        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-auto p-4">
          <div>
            <p className={label}>Result {index + 1} of {report.findings.length} · {isSigned ? "Signed off" : `${todo.length} left`}</p>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight">{active.name}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-2">
              <span className="font-medium">{active.result}</span>
              {active.flag ? <span className="rounded-full border border-primary px-2 py-0.5 text-xs font-medium">{active.flag}</span> : <span className="text-sm text-muted-foreground">No lab flag</span>}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">{active.reason}</p>
          </div>

          <div className="grid gap-2 rounded-md bg-muted p-3 text-sm">
            <p><span className="font-medium">Ordered for: </span>{report.whyOrdered}</p>
            <p><span className="font-medium">Last visit, {report.previousVisit.date}: </span>{report.previousVisit.summary}</p>
          </div>

          {isSigned ? (
            <div className="text-sm">
              <p className={label}>Your decision</p>
              <p className="font-medium">{current?.choice === "follow-up" ? "Needs follow-up" : "Acknowledged"}</p>
              {current?.note ? <p className="mt-1">{current.note}</p> : null}
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="reasoning">Your reasoning{active.flag ? "" : " (optional)"}</Label>
              {/* TODO(llm): replace the fixture suggestion with reasoning from the model. */}
              {active.suggestion && draft !== active.suggestion ? (
                <button type="button" onClick={() => setDrafts((d) => ({ ...d, [activeKey]: active.suggestion ?? "" }))} className="min-h-11 rounded-md border border-dashed border-border p-2 text-start text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="font-medium text-foreground">Use suggestion: </span>{active.suggestion}
                </button>
              ) : null}
              <Textarea id="reasoning" value={draft} onChange={(e) => setDrafts((d) => ({ ...d, [activeKey]: e.target.value }))} placeholder={active.flag ? "Why you made this call" : "Add a note if needed"} />
              <fieldset aria-label={`Decision for ${active.name}`} className={`grid gap-2 ${active.flag ? "grid-cols-2" : ""}`}>
                {pick("acknowledged")}
                {active.flag ? pick("follow-up") : null}
              </fieldset>
              {current ? <p className="text-xs text-muted-foreground">Decided: {current.choice === "acknowledged" ? "acknowledged" : "needs follow-up"}. You can change it until sign-off.</p> : null}
            </div>
          )}
        </div>

        <div className="border-t border-border p-3">
          <Button type="button" className={`${btn} w-full`} disabled={isSigned || todo.length > 0} onClick={signOff}>{isSigned ? "Signed off" : todo.length ? `Sign off report (${todo.length} left)` : "Sign off report"}</Button>
        </div>
      </aside>
    </section>
  );
}
