"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize, MessageSquareText, Minimize, Minus, PanelLeftClose, PanelLeftOpen, Plus, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { clinicalNotes, type Item } from "./note-checks";
import { patientFor } from "./patient-fixtures";
import { PdfPages, decisionMarks, markStates, tint, type Mark, type MarkState, type Selection } from "./pdf-pages";
import { reports, type Report } from "./report-fixtures";
import { suggestFor } from "./review/actions";
import { setReview, useReview, type Decided, type Decision, type LineNote } from "./review-store";
import { urgencyColor, urgencyLevels } from "./urgency";

const { acknowledged: MarkAck, "follow-up": MarkFollow, corrected: MarkFix } = decisionMarks;
import { byPriority, itemsOf, key, openItems } from "./triage";

const btn = "h-auto min-h-11 whitespace-normal transition-none";
const label = "text-xs font-medium text-muted-foreground";
const needsReasoning = (f: Item) => Boolean(f.flag || f.kind === "note");
const firstOpen = (r: Report, decisions: Partial<Record<string, Decided>>) => {
  const open = openItems(r, decisions);
  return open.find(needsReasoning) ?? open[0] ?? itemsOf(r)[0];
};
function stateOf(f: Item): MarkState { return f.kind === "note" ? "note" : f.flag ? "flag" : "normal"; }
const status = (f: Item, d?: Decision) => d === "acknowledged" ? (f.kind === "note" ? "Note stands" : "Acknowledged") : d === "follow-up" ? "Noted as incorrectly flagged" : d === "corrected" ? "Note corrected" : f.kind === "note" ? "Needs checking" : f.flag ? "Needs decision" : "Needs acknowledgement";
const Kbd = ({ children }: { children: string }) => <kbd className="rounded border border-current/30 px-1.5 font-mono text-xs opacity-70">{children}</kbd>;

// Built on first use, so a report uploaded in this tab gets its marks too. Cached so the PDF view gets the same array each render.
const marksByReport = new Map<string, Mark[]>();
const marksOf = (report: Report) => marksByReport.get(report.id) ?? marksByReport.set(report.id, itemsOf(report).map((f, i): Mark => ({
  id: f.id, anchor: f.anchor, lines: f.lines ?? 1, n: i + 1, state: stateOf(f),
  text: f.kind === "note" ? `Note conflict, ${f.name}: ${f.result}.` : f.flag ? `${f.name}: ${f.result}. Lab flag: ${f.flag}.` : `${f.name}: ${f.result}. No lab flag.`,
}))).get(report.id)!;

// navClosed starts with the reports list collapsed, so a presenter arriving from /demo sees only the report.
export function ReportReview({ initialReport, navClosed = false }: { initialReport?: string; navClosed?: boolean }) {
  const shell = useRef<HTMLElement>(null);
  const { decisions, signed, notes: lineNotes } = useReview();
  const [reportId, setReportId] = useState(reports.some((r) => r.id === initialReport) ? initialReport! : byPriority[0].id);
  const report = reports.find((r) => r.id === reportId) ?? byPriority[0];
  const items = itemsOf(report);
  const patient = patientFor(report.id);
  const [activeId, setActiveId] = useState(() => firstOpen(report, {}).id);
  const [focusTick, setFocusTick] = useState(0);
  const [zoom, setZoom] = useState(0.8);
  const [pageInfo, setPageInfo] = useState({ page: 1, total: 1 });
  const [full, setFull] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [drafts, setDrafts] = useState<Partial<Record<string, string>>>({});
  const [selection, setSelection] = useState<Selection | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [focusNote, setFocusNote] = useState<{ id: string; tick: number } | null>(null);
  const reportNotes = lineNotes[report.id] ?? [];
  const [navOpen, setNavOpen] = useState(!navClosed);
  // Model suggestions per report, fetched once each. Until they arrive (or with no key) the fixture text shows.
  const [drafted, setDrafted] = useState<Partial<Record<string, Partial<Record<string, string>>>>>({});

  const todo = openItems(report, decisions);
  const isSigned = Boolean(signed[report.id]);
  const unsigned = reports.filter((r) => !signed[r.id]).length;
  const index = Math.max(0, items.findIndex((f) => f.id === activeId));
  const active = items[index];
  const isNote = active.kind === "note";
  const activeKey = key(report.id, active.id);
  const current = decisions[activeKey];
  const draft = drafts[activeKey] ?? current?.note ?? "";
  const needsNote = needsReasoning(active) && !draft.trim();
  const canSign = !isSigned && todo.length === 0;
  const decided = Object.fromEntries(items.flatMap((f) => { const d = decisions[key(report.id, f.id)]; return d ? [[f.id, d.choice]] : []; }));
  // Notes on the document: saved reasoning, and the live draft for the item being reviewed.
  const noteTexts = Object.fromEntries(items.flatMap((f) => { const text = f.id === active.id && !isSigned ? draft : decisions[key(report.id, f.id)]?.note; return text?.trim() ? [[f.id, text]] : []; }));
  // The first sentence of a result's reason says how it was matched, the rest says what matters.
  const [matchedBy, ...why] = active.reason.split(/(?<=\.) /);
  const noteSentences = (clinicalNotes[report.id] ?? "").split(/(?<=\.) /);
  const claims = new Set(items.map((f) => f.claim));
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
    const next = reports.find((r) => r.id === id) ?? byPriority[0];
    setReportId(next.id);
    setActiveId(firstOpen(next, decisions).id);
    setPageInfo({ page: 1, total: 1 });
    setSelection(null);
  }

  function startNote(target: Selection) {
    setSelection(target);
    setNoteText("");
    setNoteOpen(true);
  }

  // Keyboard route to a note: the line of the result or note check being reviewed.
  function noteActiveLine() {
    const mark = document.querySelector<HTMLElement>(`[data-mark="${CSS.escape(activeId)}"]`);
    if (!mark) return;
    const page = Number(mark.closest<HTMLElement>("[data-page-index]")?.dataset.pageIndex ?? 1);
    const line = Number(mark.dataset.line ?? 0);
    const quote = document.querySelector<HTMLElement>(`[data-page-index="${page}"] [data-line="${line}"][data-line-text]`)?.dataset.lineText ?? active.anchor;
    startNote({ page, first: line, last: line, quote });
  }

  function saveNote() {
    if (!selection || !noteText.trim()) return;
    const note: LineNote = { id: crypto.randomUUID(), ...selection, text: noteText.trim() };
    setReview((s) => ({ ...s, notes: { ...s.notes, [report.id]: [...(s.notes[report.id] ?? []), note] } }));
    setNoteOpen(false);
    setSelection(null);
    setNoteText("");
  }

  function jumpToNote(id: string) {
    setFocusNote((current) => ({ id, tick: (current?.tick ?? 0) + 1 }));
  }

  function removeNote(id: string) {
    if (focusNote?.id === id) setFocusNote(null);
    setReview((s) => ({ ...s, notes: { ...s.notes, [report.id]: (s.notes[report.id] ?? []).filter((n) => n.id !== id) } }));
  }

  function decide(choice: Decision) {
    const entry = { choice, note: draft.trim() };
    const next = { ...decisions, [activeKey]: entry };
    setReview((s) => ({ ...s, decisions: { ...s.decisions, [activeKey]: entry } }));
    const nextOpen = items.find((x) => !next[key(report.id, x.id)]);
    if (nextOpen) select(nextOpen.id);
  }

  function signOff() {
    setReview((s) => ({ ...s, signed: { ...s.signed, [report.id]: true } }));
    const next = byPriority.find((r) => r.id !== report.id && !signed[r.id]);
    if (next) openReport(next.id);
  }

  function go(step: number) {
    select(items[(index + step + items.length) % items.length].id);
  }

  useEffect(() => {
    if (drafted[report.id]) return;
    let live = true;
    suggestFor({ reportId: report.id }).then((s) => { if (live) setDrafted((d) => ({ ...d, [report.id]: s })); }, () => undefined);
    return () => { live = false; };
  }, [report.id, drafted]);

  const suggestion = drafted[report.id]?.[active.id] ?? active.suggestion;
  const useSuggestion = () => { if (suggestion) setDrafts((d) => ({ ...d, [activeKey]: suggestion })); };

  // Keyboard shortcuts for fast review. The ref keeps the window listener on the latest state.
  const onKey = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    onKey.current = (e) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "Enter" && !isSigned && !needsNote) { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); decide(isNote ? "corrected" : "acknowledged"); }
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
      else if (k === "n") noteActiveLine();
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
    "follow-up": { text: "Incorrect flag", key: "F" },
    corrected: { text: "Correct note", key: "C" },
  };
  const pick = (choice: Decision, primary: boolean) => (
    <Button type="button" className={`${btn} h-12 justify-between text-sm`} variant={(current ? current.choice === choice : primary && !needsNote) ? "default" : "outline"} aria-pressed={current?.choice === choice} aria-keyshortcuts={choices[choice].key} disabled={needsNote} onClick={() => decide(choice)}>
      {choices[choice].text}<Kbd>{choices[choice].key}</Kbd>
    </Button>
  );
  const clamp = showContext ? "" : "line-clamp-1";

  return (
    <section ref={shell} aria-labelledby="report-title" className={`grid min-h-0 flex-1 bg-background ${navOpen ? "lg:grid-cols-[15rem_minmax(0,1fr)_23rem]" : "lg:grid-cols-[3.5rem_minmax(0,1fr)_23rem]"}`}>
      <h2 id="report-title" className="sr-only">Review</h2>

      <nav aria-label="Reports" className="flex min-h-0 min-w-0 flex-col border-b border-border lg:border-r lg:border-b-0">
        <div className="flex items-center gap-2 p-2 lg:flex-col lg:items-stretch">
          <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 transition-none" aria-expanded={navOpen} aria-controls={navOpen ? "reports-list" : undefined} aria-label={navOpen ? "Collapse reports" : "Expand reports"} onClick={() => setNavOpen((v) => !v)}>
            {navOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
          </Button>
          {navOpen ? (
            <p className={`${label} min-w-0 truncate px-1 pb-1`}>{unsigned ? `Most urgent first · ${unsigned} to sign off` : "All reports signed off"}</p>
          ) : (
            <span aria-hidden className="mx-auto rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums">{unsigned}</span>
          )}
        </div>
        {navOpen ? (
          <ul id="reports-list" aria-label="Reports list" className="grid min-h-0 flex-1 content-start gap-1 overflow-auto p-2 pt-0">
            {byPriority.map((r) => {
              const open = openItems(r, decisions).length;
              return (
                <li key={r.id}>
                  <Button type="button" variant={r.id === report.id ? "secondary" : "ghost"} aria-pressed={r.id === report.id} className={`${btn} w-full flex-col items-stretch gap-0.5 px-3 py-2 text-start`} onClick={() => openReport(r.id)}>
                    <span className="flex w-full justify-between gap-2">
                      <span className="truncate font-semibold">{r.title}</span>
                      <span className="shrink-0 text-xs font-normal tabular-nums whitespace-nowrap text-muted-foreground">{signed[r.id] ? "Signed off" : open ? `${open} to review` : "Ready to sign"}</span>
                    </span>
                    <span className="w-full truncate text-xs font-normal text-muted-foreground">{patientFor(r.id)?.name ?? r.patient}</span>
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </nav>

      <div className="flex h-[80dvh] min-h-0 min-w-0 flex-col lg:h-auto">
        <div className="flex items-center gap-1 border-b border-border bg-card px-2">
          <p className="min-w-0 flex-1 truncate px-1 text-sm"><span className="font-semibold">{report.title}</span><span className="text-muted-foreground"> · {patient?.name ?? report.patient} · {report.order} · Page {pageInfo.page} of {pageInfo.total}</span></p>
          <button type="button" popoverTarget="highlight-key" style={{ anchorName: "--key-button" }} className={buttonVariants({ variant: "ghost", className: "h-11 px-3 text-sm transition-none" })}>Key</button>
          <div id="highlight-key" popover="auto" className="key-popover fixed m-0 w-max rounded-md border border-border bg-card p-3 text-sm whitespace-nowrap text-foreground shadow-md">
            <p className={`${label} pb-2`}>Urgency colours</p>
            <ul className="grid gap-1.5 pb-3">
              {urgencyLevels.map((level) => <li key={level} className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: urgencyColor[level] }} />{level}</li>)}
            </ul>
            <p className={`${label} pb-2`}>Highlight colours</p>
            <ul className="grid gap-1.5">
              {Object.values(markStates).map((m) => <li key={m.label} className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: m.color }} />{m.label}</li>)}
              <li className="flex items-center gap-2"><MarkAck aria-hidden className="size-3.5" strokeWidth={3} />Acknowledged</li>
              <li className="flex items-center gap-2"><MarkFollow aria-hidden className="size-3.5" strokeWidth={3} />Incorrectly flagged</li>
              <li className="flex items-center gap-2"><MarkFix aria-hidden className="size-3.5" strokeWidth={3} />Note corrected</li>
              <li className="flex items-center gap-2"><MessageSquareText aria-hidden className="size-3.5" strokeWidth={2.5} />Your note, hover to read</li>
              <li className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: "var(--brand)" }} />Your note on a line</li>
            </ul>
          </div>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}><Minus /></Button>
          <span className="w-11 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))}><Plus /></Button>
          <Button type="button" variant="ghost" size="icon" className="size-11 transition-none" aria-label={full ? "Exit full screen" : "Full screen"} onClick={toggleFull}>{full ? <Minimize /> : <Maximize />}</Button>
        </div>
        {selection && !isSigned ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted px-2 py-1.5">
            <p className="min-w-0 flex-1 truncate text-sm">
              {selection.first === selection.last ? `Line ${selection.first + 1}` : `Lines ${selection.first + 1} to ${selection.last + 1}`} on page {selection.page}
              <span className="text-muted-foreground"> · {selection.quote}</span>
            </p>
            <Button type="button" className="min-h-11 transition-none" onClick={() => { setNoteText(""); setNoteOpen(true); }} aria-keyshortcuts="N">Add note</Button>
            <Button type="button" variant="ghost" className="min-h-11 transition-none" onClick={() => setSelection(null)}>Clear</Button>
          </div>
        ) : null}
        <div className="min-h-0 flex-1">
          <PdfPages key={report.file} file={report.file} zoom={zoom} marks={marksOf(report)} activeId={activeId} decided={decided} notes={noteTexts} lineNotes={reportNotes} selection={selection} focusNote={focusNote} focusTick={focusTick} onSelect={select} onSelectLines={setSelection} onPage={onPage} />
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

        <div className="grid min-h-0 flex-1 content-start gap-4 overflow-auto p-4">
          <div>
            <p className={label}>{isNote ? "Note check" : "Result"} {index + 1} of {items.length} · {isSigned ? "Signed off" : `${todo.length} left`}</p>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight">{active.name}</h3>
            {isNote ? (
              <div className="mt-3 grid gap-3 text-sm">
                <div><p className={label}>Your note says</p><blockquote className="mt-1 border-l-4 pl-3 text-base" style={{ borderColor: markStates.note.color }}>{active.claim}</blockquote></div>
                <div>
                  <p className={label}>The report shows</p>
                  <p className="mt-1 text-base font-medium">{active.result}</p>
                  <p className="mt-1 text-muted-foreground">Report line: &ldquo;{active.anchor}&rdquo;</p>
                </div>
                <p className="text-muted-foreground">{active.reason}</p>
              </div>
            ) : (
              <>
                <p className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-lg font-medium">{active.result}</span>
                  {active.flag ? <span className="text-sm font-medium" style={{ color: markStates.flag.color }}>Lab flag: {active.flag}</span> : <span className="text-sm font-medium" style={{ color: markStates.normal.color }}>No lab flag</span>}
                </p>
                <p className="mt-2 text-sm">{why.length ? why.join(" ") : matchedBy}</p>
                {why.length ? <p className="mt-1 text-xs text-muted-foreground">{matchedBy}</p> : null}
              </>
            )}
          </div>

          <div className="grid gap-1.5 rounded-md bg-muted p-3 text-sm">
            <p className={clamp}><span className="font-medium">Ordered for: </span>{report.whyOrdered}</p>
            <p className={clamp}><span className="font-medium">Last visit, {report.previousVisit.date}: </span>{report.previousVisit.summary}</p>
            {noteSentences[0] ? (
              <p className={clamp}><span className="font-medium">Your note: </span>{(showContext || !noteSentences.some((s) => claims.has(s)) ? noteSentences : noteSentences.filter((s) => claims.has(s))).map((s, i) => claims.has(s) ? <mark key={i} className="rounded-sm px-0.5 text-foreground" style={{ background: tint("note", s === active.claim ? 30 : 14) }}>{s} </mark> : `${s} `)}</p>
            ) : null}
            <button type="button" aria-expanded={showContext} onClick={() => setShowContext((v) => !v)} className="min-h-11 justify-self-start text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{showContext ? "Show less" : "Show full context"}</button>
          </div>

          {reportNotes.length ? (
            <section aria-labelledby="your-notes" className="grid gap-2">
              <h4 id="your-notes" className={label}>Your notes on this report</h4>
              <ul className="grid gap-2">
                {reportNotes.map((note) => (
                  <li key={note.id} className={`rounded-md border p-2 ${focusNote?.id === note.id ? "border-primary bg-muted" : "border-border"}`}>
                    <div className="flex items-start justify-between gap-2">
                      <button type="button" onClick={() => jumpToNote(note.id)} className="min-h-11 flex-1 text-start focus-visible:outline-2 focus-visible:outline-ring">
                        <span className="block text-xs text-muted-foreground">
                          Page {note.page}, {note.first === note.last ? `line ${note.first + 1}` : `lines ${note.first + 1} to ${note.last + 1}`} · <span className="font-medium text-primary underline-offset-4 hover:underline">Go to line</span>
                        </span>
                        <span className="mt-1 block">{note.text}</span>
                      </button>
                      {isSigned ? null : (
                        <Button type="button" variant="ghost" size="icon-sm" className="-my-1 shrink-0 transition-none" aria-label={`Remove note on page ${note.page}`} onClick={() => removeNote(note.id)}><Trash2 /></Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {isSigned ? (
            <div className="text-sm">
              <p className={label}>Your decision</p>
              <p className="font-medium">{status(active, current?.choice)}</p>
              {current?.note ? <p className="mt-1">{current.note}</p> : null}
            </div>
          ) : null}
        </div>

        {isSigned ? null : (
          <div className="grid gap-2 border-t border-border p-3">
            <Label htmlFor="reasoning">{isNote ? "What is right, and why" : "Your reasoning"}{needsReasoning(active) ? "" : " (optional)"}</Label>
            {suggestion && draft !== suggestion ? (
              <button type="button" aria-keyshortcuts="U" onClick={useSuggestion} className="flex min-h-11 items-start gap-2 rounded-md border border-dashed border-border p-2 text-start text-sm text-muted-foreground hover:border-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                <span className="line-clamp-3 flex-1"><span className="font-medium text-foreground">Use suggestion: </span>{suggestion}</span><Kbd>U</Kbd>
              </button>
            ) : null}
            <Textarea id="reasoning" value={draft} onChange={(e) => setDrafts((d) => ({ ...d, [activeKey]: e.target.value }))} placeholder={isNote ? "The correction, or why the note stands" : active.flag ? "Why you made this call" : "Add a note if needed"} className="min-h-11 max-h-32" />
            <fieldset aria-label={`Decision for ${active.name}`} className={`grid gap-2 ${needsReasoning(active) ? "grid-cols-2" : ""}`}>
              {isNote ? <>{pick("corrected", true)}{pick("acknowledged", false)}</> : <>{pick("acknowledged", true)}{active.flag ? pick("follow-up", false) : null}</>}
            </fieldset>
            <p className="text-xs text-muted-foreground">{needsNote ? (isNote ? "Write the correction or why the note stands to decide." : "The lab flagged this result. Add your reasoning to decide.") : current ? `Decided: ${status(active, current.choice).toLowerCase()}. You can change it until sign-off.` : "Decide, then the next open item comes up."}</p>
          </div>
        )}

        <div className="border-t border-border p-3">
          <Button type="button" variant={canSign ? "default" : "outline"} className={`${btn} h-12 w-full justify-between text-base`} aria-keyshortcuts="S" disabled={!canSign} onClick={signOff}>{isSigned ? "Signed off" : todo.length ? `Sign off report (${todo.length} left)` : "Sign off report"}<Kbd>S</Kbd></Button>
        </div>
      </aside>

      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add note</DialogTitle>
            <DialogDescription>
              {selection ? `Page ${selection.page}, ${selection.first === selection.last ? `line ${selection.first + 1}` : `lines ${selection.first + 1} to ${selection.last + 1}`} · ${report.title}` : ""}
            </DialogDescription>
          </DialogHeader>
          {selection ? <blockquote className="max-h-24 overflow-auto rounded-md border-l-4 bg-muted p-2 text-sm" style={{ borderColor: "var(--brand)" }}>{selection.quote}</blockquote> : null}
          <div className="grid gap-1.5">
            <Label htmlFor="line-note">Your note</Label>
            <Textarea id="line-note" value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="What you noticed on this line" className="min-h-24" />
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" className="min-h-11" />}>Cancel</DialogClose>
            <Button type="button" className="min-h-11" disabled={!noteText.trim()} onClick={saveNote}>Save note</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
