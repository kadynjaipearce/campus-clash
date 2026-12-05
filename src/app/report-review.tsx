"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Minus, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  const [decisions, setDecisions] = useState<Partial<Record<string, Decision>>>({});
  const [signed, setSigned] = useState<Partial<Record<string, true>>>({});

  const left = (r: (typeof reports)[number]) => r.findings.filter((f) => !decisions[key(r.id, f.id)]);
  const todo = left(report);
  const isSigned = Boolean(signed[report.id]);
  const unsigned = reports.filter((r) => !signed[r.id]).length;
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

  function decide(f: Finding, d: Decision) {
    const next = { ...decisions, [key(report.id, f.id)]: d };
    setDecisions(next);
    const nextOpen = report.findings.find((x) => !next[key(report.id, x.id)]);
    if (nextOpen) select(nextOpen.id);
  }

  function signOff() {
    setSigned((s) => ({ ...s, [report.id]: true }));
    const next = reports.find((r) => r.id !== report.id && !signed[r.id]);
    if (next) openReport(next.id);
  }

  function nextToReview() {
    const pool = todo.length ? todo : report.findings;
    const at = pool.findIndex((f) => f.id === activeId);
    select(pool[(at + 1) % pool.length].id);
  }

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void shell.current?.requestFullscreen();
  }

  return (
    <section ref={shell} aria-labelledby="report-title" className="flex min-h-0 flex-1 flex-col bg-background">
      <h2 id="report-title" className="sr-only">Reports</h2>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-card px-3 py-1.5">
        <p className="min-w-0 truncate font-semibold">{report.title}.pdf</p>
        <dl className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm">
          {[["Order", report.order], ["Collected", report.collected]].map(([name, value]) => (
            <div key={name} className="flex items-baseline gap-1.5"><dt className={label}>{name}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <span className="px-2 text-sm tabular-nums text-muted-foreground">Page {pageInfo.page} of {pageInfo.total}</span>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}><Minus /></Button>
          <span className="w-12 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))}><Plus /></Button>
          <Button type="button" variant="outline" className={btn} onClick={nextToReview}>Next to review</Button>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label={full ? "Exit full screen" : "Full screen"} onClick={toggleFull}>{full ? <Minimize /> : <Maximize />}</Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[13rem_minmax(0,1fr)_21rem]">
        <nav aria-label="Reports" className="min-w-0 overflow-auto border-b border-border p-2 lg:border-r lg:border-b-0">
          <p className={`${label} px-2 pt-1 pb-2`}>{unsigned ? `${unsigned} to sign off` : "All reports signed off"}</p>
          <ul className="flex gap-1 overflow-x-auto lg:grid">
            {reports.map((r) => {
              const open = left(r).length;
              const locked = r.id !== report.id && !isSigned;
              return (
                <li key={r.id} className="min-w-40 lg:min-w-0">
                  <Button type="button" variant={r.id === report.id ? "secondary" : "ghost"} aria-pressed={r.id === report.id} disabled={locked} className={`${btn} w-full flex-col items-start gap-0.5 px-3 py-2 text-start`} onClick={() => openReport(r.id)}>
                    <span className="font-semibold">{r.title}</span>
                    <span className="text-xs font-normal text-muted-foreground">{r.order} · {signed[r.id] ? "Signed off" : `${open} to review`}</span>
                  </Button>
                </li>
              );
            })}
          </ul>
          {!isSigned ? <p className="px-2 pt-2 text-xs text-muted-foreground">Sign off this report to open another.</p> : null}
        </nav>

        <div className="h-[80dvh] min-h-0 min-w-0 lg:h-auto">
          <PdfPages key={report.file} file={report.file} zoom={zoom} marks={marksByReport.get(report.id) ?? []} activeId={activeId} focusTick={focusTick} onSelect={select} onPage={onPage} />
        </div>

        <aside aria-label="Comments" className="flex min-h-0 min-w-0 flex-col border-t border-border lg:border-t-0 lg:border-l">
          <div className="grid gap-1 border-b border-border bg-card p-3">
            <p className={label}>Looking for: {report.ordered}</p>
            <p className="text-sm font-semibold">Found {report.findings.length} of {report.findings.length} ordered. {isSigned ? "Report signed off." : todo.length ? `${todo.length} still need your review.` : "All reviewed. Ready to sign off."}</p>
          </div>
          <ul aria-label="Ordered results" className="grid min-h-0 flex-1 content-start gap-2 overflow-auto p-3">
            {report.findings.map((f, i) => {
              const decision = decisions[key(report.id, f.id)];
              return (
                <li key={f.id} className={`rounded-md border p-1 ${activeId === f.id ? "border-foreground" : "border-transparent"}`}>
                  <Button type="button" variant="ghost" aria-pressed={activeId === f.id} className={`${btn} w-full flex-col items-start gap-0.5 px-2 text-start`} onClick={() => select(f.id)}>
                    <span className="font-semibold">{i + 1}. {f.name}</span>
                    <span className="text-sm font-normal">{f.result}{f.flag ? ` · Lab flag: ${f.flag}` : " · No lab flag"}</span>
                    {activeId === f.id ? null : <span className="text-xs font-normal text-muted-foreground">{status(f, decision)}</span>}
                  </Button>
                  {activeId === f.id ? <div className="grid gap-2 px-2 pb-1">
                    <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Why: </span>{f.reason}</p>
                    <Badge variant="outline" className="w-fit">{status(f, decision)}</Badge>
                    <fieldset aria-label={`Decision for ${f.name}`} disabled={isSigned} className="flex flex-wrap gap-2">
                      <Button type="button" className={btn} variant={f.flag ? "default" : "outline"} aria-pressed={decision === "acknowledged"} onClick={() => decide(f, "acknowledged")}>Acknowledge</Button>
                      {f.flag ? <Button type="button" variant="outline" className={btn} aria-pressed={decision === "follow-up"} onClick={() => decide(f, "follow-up")}>Needs follow-up</Button> : null}
                    </fieldset>
                  </div> : null}
                </li>
              );
            })}
          </ul>
          <div className="grid gap-2 border-t border-border bg-card p-3">
            <Button type="button" className={btn} disabled={isSigned || todo.length > 0} onClick={signOff}>{isSigned ? "Signed off" : "Sign off report"}</Button>
            <p className="text-xs text-muted-foreground">{isSigned ? "Decisions are locked." : todo.length ? `Review ${todo.length} more ${todo.length === 1 ? "result" : "results"} to sign off.` : "Every result has a decision."} The assistant only locates results and repeats the lab&apos;s flags. A clinician decides what they mean.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
