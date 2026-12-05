"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize, Minimize, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PdfPages, decisionMarks, markStates, tint, type Mark, type MarkState } from "./pdf-pages";
import { clinicalNotes, noteChecks, type Item } from "./note-checks";
import { reports } from "./report-fixtures";

type Decision = "acknowledged" | "follow-up" | "corrected";
const itemsOf = (r: (typeof reports)[number]): readonly Item[] => [...r.findings, ...(noteChecks[r.id] ?? [])];
const needsReasoning = (f: Item) => Boolean(f.flag || f.kind === "note");
const firstOpen = (r: (typeof reports)[number]) => itemsOf(r).find(needsReasoning) ?? itemsOf(r)[0];
const btn = "h-auto min-h-11 whitespace-normal transition-none";
const label = "text-xs font-medium text-muted-foreground";

const marksByReport = new Map(reports.map((report) => [report.id, itemsOf(report).map((f, i): Mark => ({
  id: f.id, anchor: f.anchor, lines: f.lines ?? 1, n: i + 1, state: stateOf(f),
  text: f.kind === "note" ? `Note conflict, ${f.name}: ${f.result}.` : f.flag ? `${f.name}: ${f.result}. Lab flag: ${f.flag}.` : `${f.name}: ${f.result}. No lab flag.`,
}))]));
const key = (reportId: string, findingId: string) => `${reportId}:${findingId}`;
type Decided = { choice: Decision; note: string };
const Kbd = ({ children }: { children: string }) => <kbd className="rounded border border-current/30 px-1.5 font-mono text-xs opacity-70">{children}</kbd>;
function stateOf(f: Item): MarkState { return f.kind === "note" ? "note" : f.flag ? "flag" : "normal"; }
const status = (f: Item, d?: Decision) => d === "acknowledged" ? (f.kind === "note" ? "Note stands" : "Acknowledged") : d === "follow-up" ? "Marked for follow-up" : d === "corrected" ? "Note corrected" : f.kind === "note" ? "Needs checking" : f.flag ? "Needs decision" : "Needs acknowledgement";

export function ReportReview({ initialReport }: { initialReport?: string }) {
  const shell = useRef<HTMLElement>(null);
  const [reportId, setReportId] = useState(reports.some((r) => r.id === initialReport) ? initialReport! : reports[0].id);
  const report = reports.find((r) => r.id === reportId) ?? reports[0];
  const items = itemsOf(report);
  const [activeId, setActiveId] = useState(firstOpen(report).id);
  const [focusTick, setFocusTick] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pageInfo, setPageInfo] = useState({ page: 1, total: 1 });
  const [full, setFull] = useState(false);
  // shortcut: decisions and sign-offs reset on reload, persist when reviews need an audit trail.
  const [decisions, setDecisions] = useState<Partial<Record<string, Decided>>>({});
  const [drafts, setDrafts] = useState<Partial<Record<string, string>>>({});
  const [signed, setSigned] = useState<Partial<Record<string, true>>>({});

  const left = (r: (typeof reports)[number]) => itemsOf(r).filter((f) => !decisions[key(r.id, f.id)]);
  const todo = left(report);
  const isSigned = Boolean(signed[report.id]);
  const unsigned = reports.filter((r) => !signed[r.id]).length;
  const index = Math.max(0, items.findIndex((f) => f.id === activeId));
  const active = items[index];
  const isNote = active.kind === "note";
  const activeKey = key(report.id, active.id);
  const current = decisions[activeKey];
  const draft = drafts[activeKey] ?? current?.note ?? "";
  const needsNote = needsReasoning(active) && !draft.trim();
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
    setActiveId(firstOpen(next).id);
    setPageInfo({ page: 1, total: 1 });
  }

  function decide(choice: Decision) {
    const next = { ...decisions, [activeKey]: { choice, note: draft.trim() } };
    setDecisions(next);
    const nextOpen = items.find((x) => !next[key(report.id, x.id)]);
    if (nextOpen) select(nextOpen.id);
  }

  function signOff() {
    setSigned((s) => ({ ...s, [report.id]: true }));
    const next = reports.find((r) => r.id !== report.id && !signed[r.id]);
    if (next) openReport(next.id);
  }

  function go(step: number) {
    select(items[(index + step + items.length) % items.length].id);
  }

  const useSuggestion = () => { if (active.suggestion) setDrafts((d) => ({ ...d, [activeKey]: active.suggestion ?? "" })); };
  const canSign = !isSigned && todo.length === 0;
  const decided = Object.fromEntries(items.flatMap((f) => { const d = decisions[key(report.id, f.id)]; return d ? [[f.id, d.choice]] : []; }));

  // Keyboard shortcuts for fast review. The ref keeps the window listener on the latest state.
  const onKey = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    onKey.current = (e) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "Enter" && !isSigned && !needsNote) { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); decide("acknowledged"); }
        return;
      }
      const t = e.target as HTMLElement;
      if (e.key === "Escape" && t.closest("textarea")) return (t as HTMLTextAreaElement).blur();
      if (e.altKey || t.closest("input, textarea, select, [contenteditable]")) return;
      const k = e.key.toLowerCase();
      if (k === "arrowright" || k === "j") go(1);
      else if (k === "arrowleft" || k === "k") go(-1);
      else if (isSigned) return;
      else if (k === "a" && !needsNote) decide("acknowledged");
      else if (k === "f" && active.flag && !isNote && !needsNote) decide("follow-up");
      else if (k === "c" && isNote && !needsNote) decide("corrected");
      else if (k === "u") useSuggestion();
      else if (k === "r") document.getElementById("reasoning")?.focus();
      else if (k === "s" && canSign) signOff();
      else return;
      e.preventDefault();
    };
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void shell.current?.requestFullscreen();
  }

  const choices: Record<Decision, { text: string; key: string }> = {
    acknowledged: { text: isNote ? "Note stands" : "Acknowledge", key: "A" },
    "follow-up": { text: "Follow up", key: "F" },
    corrected: { text: "Correct note", key: "C" },
  };
  const pick = (choice: Decision, primary: boolean) => (
    <Button type="button" className={`${btn} h-12 justify-between text-base`} variant={primary ? "default" : "outline"} aria-pressed={current?.choice === choice} aria-keyshortcuts={choices[choice].key} disabled={needsNote} onClick={() => decide(choice)}>
      {choices[choice].text}<Kbd>{choices[choice].key}</Kbd>
    </Button>
  );
  const noteSentences = (clinicalNotes[report.id] ?? "").split(/(?<=\.) /);
  const claims = new Set(items.map((f) => f.claim));

  return (
    <section ref={shell} aria-labelledby="report-title" className="grid min-h-0 flex-1 bg-background lg:grid-cols-[15rem_minmax(0,1fr)_22rem]">
      <h2 id="report-title" className="sr-only">Reports</h2>

      <nav aria-label="Reports" className="min-w-0 overflow-auto border-b border-border p-3 lg:border-r lg:border-b-0">
        <p className={`${label} px-1 pb-2`}>{unsigned ? `Queue · ${unsigned} to sign off` : "Queue · all signed off"}</p>
        <ul className="flex gap-1 overflow-x-auto lg:grid">
          {reports.map((r) => {
            const done = itemsOf(r).length - left(r).length;
            const locked = r.id !== report.id && !isSigned;
            return (
              <li key={r.id} className="min-w-44 lg:min-w-0">
                <Button type="button" variant={r.id === report.id ? "secondary" : "ghost"} aria-pressed={r.id === report.id} disabled={locked} className={`${btn} w-full flex-col items-stretch gap-1 px-3 py-2 text-start`} onClick={() => openReport(r.id)}>
                  <span className="flex justify-between gap-2"><span className="font-semibold">{r.title}</span><span className="text-xs font-normal tabular-nums text-muted-foreground">{signed[r.id] ? "Signed off" : `${done}/${itemsOf(r).length}`}</span></span>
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
          <ul aria-label="Highlight colours" className="hidden items-center gap-3 px-2 text-xs text-muted-foreground xl:flex">
            {Object.values(markStates).map((m) => <li key={m.label} className="flex items-center gap-1"><span className="size-2.5 rounded-full" style={{ background: m.color }} />{m.label}</li>)}
            <li>{decisionMarks.acknowledged} Acknowledged</li>
            <li>{decisionMarks["follow-up"]} Follow up</li>
            <li>{decisionMarks.corrected} Note corrected</li>
          </ul>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}><Minus /></Button>
          <span className="w-11 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))}><Plus /></Button>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label={full ? "Exit full screen" : "Full screen"} onClick={toggleFull}>{full ? <Minimize /> : <Maximize />}</Button>
        </div>
        <div className="min-h-0 flex-1">
          <PdfPages key={report.file} file={report.file} zoom={zoom} marks={marksByReport.get(report.id) ?? []} activeId={activeId} decided={decided} focusTick={focusTick} onSelect={select} onPage={onPage} />
        </div>
      </div>

      <aside aria-label="Review" className="flex min-h-0 min-w-0 flex-col border-t border-border lg:border-t-0 lg:border-l">
        <div className="flex items-center gap-1 border-b border-border px-2">
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Previous result" onClick={() => go(-1)}><ChevronLeft /></Button>
          <ol aria-label="Results" className="flex flex-1 gap-1">
            {items.map((f, i) => {
              const done = Boolean(decisions[key(report.id, f.id)]);
              return (
                <li key={f.id} className="flex-1">
                  <button type="button" aria-current={activeId === f.id ? "step" : undefined} aria-label={`${f.kind === "note" ? "Note check" : "Result"} ${i + 1}: ${f.name}, ${status(f, decisions[key(report.id, f.id)]?.choice).toLowerCase()}`} onClick={() => select(f.id)} className="grid h-11 w-full items-center rounded-sm focus-visible:outline-2 focus-visible:outline-ring">
                    <span className="h-1.5 rounded-full" style={{ background: tint(stateOf(f), done || activeId === f.id ? 100 : 30), outline: activeId === f.id ? "1.5px solid var(--foreground)" : undefined, outlineOffset: 2 }} />
                  </button>
                </li>
              );
            })}
          </ol>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Next result" onClick={() => go(1)}><ChevronRight /></Button>
        </div>

        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-auto p-4">
          <div>
            <p className={label}>{isNote ? "Note check" : "Result"} {index + 1} of {items.length} · {isSigned ? "Signed off" : `${todo.length} left`}</p>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight">{active.name}</h3>
            {isNote ? (
              <div className="mt-3 grid gap-3 text-sm">
                <div><p className={label}>Your note says</p><blockquote className="mt-1 border-l-4 pl-3 text-base" style={{ borderColor: markStates.note.color }}>{active.claim}</blockquote></div>
                <div><p className={label}>The report shows</p><p className="mt-1 text-base font-medium">{active.result}</p></div>
              </div>
            ) : (
            <p className="mt-1 flex flex-wrap items-center gap-2">
              <span className="font-medium">{active.result}</span>
              {active.flag ? <span className="text-sm font-medium" style={{ color: markStates.flag.color }}>Lab flag: {active.flag}</span> : null}
              <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: tint(stateOf(active), 15) }}><span className="size-2 rounded-full" style={{ background: markStates[stateOf(active)].color }} />{active.flag ? "Needs decision" : "No lab flag"}</span>
            </p>
            )}
            <p className="mt-3 text-sm text-muted-foreground">{active.reason}</p>
          </div>

          <div className="grid gap-2 rounded-md bg-muted p-3 text-sm">
            <p><span className="font-medium">Ordered for: </span>{report.whyOrdered}</p>
            <p><span className="font-medium">Last visit, {report.previousVisit.date}: </span>{report.previousVisit.summary}</p>
            {noteSentences[0] ? (
              <p><span className="font-medium">Your note: </span>{noteSentences.map((s, i) => claims.has(s) ? <mark key={i} className="rounded-sm px-0.5 text-foreground" style={{ background: tint("note", s === active.claim ? 30 : 14) }}>{s} </mark> : `${s} `)}</p>
            ) : null}
          </div>

          {isSigned ? (
            <div className="text-sm">
              <p className={label}>Your decision</p>
              <p className="font-medium">{status(active, current?.choice)}</p>
              {current?.note ? <p className="mt-1">{current.note}</p> : null}
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="reasoning">{isNote ? "What is right, and why" : "Your reasoning"}{needsReasoning(active) ? "" : " (optional)"}</Label>
              {/* TODO(llm): replace the fixture suggestion with reasoning from the model. */}
              {active.suggestion && draft !== active.suggestion ? (
                <button type="button" aria-keyshortcuts="U" onClick={useSuggestion} className="flex min-h-11 items-start gap-2 rounded-md border border-dashed border-border p-2 text-start text-sm text-muted-foreground hover:border-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="flex-1"><span className="font-medium text-foreground">Use suggestion: </span>{active.suggestion}</span><Kbd>U</Kbd>
                </button>
              ) : null}
              <Textarea id="reasoning" value={draft} onChange={(e) => setDrafts((d) => ({ ...d, [activeKey]: e.target.value }))} placeholder={isNote ? "The correction, or why the note stands" : active.flag ? "Why you made this call" : "Add a note if needed"} />
              <fieldset aria-label={`Decision for ${active.name}`} className={`grid gap-2 ${needsReasoning(active) ? "grid-cols-2" : ""}`}>
                {isNote ? <>{pick("corrected", true)}{pick("acknowledged", false)}</> : <>{pick("acknowledged", true)}{active.flag ? pick("follow-up", false) : null}</>}
              </fieldset>
              {current ? <p className="text-xs text-muted-foreground">Decided: {status(active, current.choice).toLowerCase()}. You can change it until sign-off.</p> : null}
              <p className="text-xs text-muted-foreground">Keys: {isNote ? "C correct note, A note stands" : "A acknowledge, F follow up"}, U suggestion, R reasoning, arrows to move, S sign off.</p>
            </div>
          )}
        </div>

        <div className="border-t border-border p-3">
          <Button type="button" className={`${btn} h-12 w-full justify-between text-base`} aria-keyshortcuts="S" disabled={!canSign} onClick={signOff}>{isSigned ? "Signed off" : todo.length ? `Sign off report (${todo.length} left)` : "Sign off report"}<Kbd>S</Kbd></Button>
        </div>
      </aside>
    </section>
  );
}
