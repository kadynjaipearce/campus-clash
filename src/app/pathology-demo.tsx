"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { categories, investigations, type Investigation } from "./investigation-fixtures";

type Decision = "confirmed" | "left-open";
const filters = ["All", ...categories] as const;
const buttonClass = "h-auto min-h-11 whitespace-normal transition-none";
const requestDate = "5 December 2026";

function openTests(request: Investigation, decision?: Decision) {
  return [
    ...(request.candidate && decision !== "confirmed" ? [request.candidate.requested] : []),
    ...request.missing,
  ];
}

export function InvestigationsInbox() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [selected, setSelected] = useState(investigations[0].id);
  const [previousVisit, setPreviousVisit] = useState(false);
  // shortcut: decisions reset on reload, persist them when the demo needs shared reviews.
  const [decisions, setDecisions] = useState<Partial<Record<string, Decision>>>({});
  const visible = investigations.filter((item) => filter === "All" || item.category === filter);
  const request = visible.find((item) => item.id === selected) ?? visible[0];
  const { candidate } = request;
  const decision = decisions[request.id];
  const confirmed = decision === "confirmed";
  const isPathology = request.category === "Pathology";
  const olderReport = isPathology && previousVisit;
  const open = openTests(request, decision);
  const needsReview = investigations.filter((item) => item.candidate && !decisions[item.id]).length;
  const totalOpen = investigations.reduce((total, item) => total + openTests(item, decisions[item.id]).length, 0);

  function changeVisit(previous: boolean) {
    if (previous === previousVisit) return;
    setPreviousVisit(previous);
    setDecisions((current) => ({ ...current, [request.id]: undefined }));
  }

  return (
    <section aria-labelledby="inbox-title" className="grid min-w-0 gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
      <nav aria-label="Investigation categories" className="border-b border-border pb-4 lg:border-r lg:border-b-0 lg:pr-4">
        <p className="mb-2 text-xs font-semibold tracking-wide uppercase">Workspace</p>
        <div className="flex flex-wrap gap-1 lg:grid">
          {filters.map((item) => (
            <Button key={item} type="button" variant={filter === item ? "default" : "ghost"} aria-pressed={filter === item} className={`${buttonClass} justify-start px-3`} onClick={() => setFilter(item)}>{item}</Button>
          ))}
        </div>
      </nav>
      <div className="grid min-w-0 gap-6">
      <div>
        <p className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">Practice workspace</p>
        <h2 id="inbox-title" className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Investigations inbox</h2>
        <p className="mt-2 text-sm text-muted-foreground">Match incoming reports to orders and see which tests are still open.</p>
      </div>

      <dl className="grid grid-cols-3 gap-2 sm:gap-4">
        {[["Requests", investigations.length], ["Need review", needsReview], ["Open tests", totalOpen]].map(([label, count]) => (
          <Card key={label} size="sm" className="gap-1 px-2 sm:px-4">
            <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums sm:text-2xl">{count}</dd>
          </Card>
        ))}
      </dl>

      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,3fr)]">
        <Card className="min-w-0">
          <CardHeader><h3 className="text-base font-semibold">Request queue</h3></CardHeader>
          <CardContent className="grid gap-4">
            <ul aria-label="Requests" className="grid gap-2">
              {visible.map((item) => {
                const count = openTests(item, decisions[item.id]).length;
                const awaitingReview = item.candidate && !decisions[item.id];
                return (
                  <li key={item.id}>
                    <Button type="button" variant={item.id === request.id ? "secondary" : "ghost"} aria-pressed={item.id === request.id} className={`${buttonClass} w-full flex-col items-start gap-1 px-3 py-2 text-start`} onClick={() => setSelected(item.id)}>
                      <span className="font-semibold">{item.title}</span>
                      <span className="text-xs text-muted-foreground">{item.id} · {awaitingReview ? "Needs review" : count ? `${count} open` : "Reports matched"}</span>
                    </Button>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{request.category}</Badge>
              <span className="font-mono text-xs text-muted-foreground">{request.id} · Synthetic patient {request.patient}</span>
            </div>
            <h3 className="text-xl font-semibold">{request.title}</h3>
            <output className="block rounded-md border border-border bg-muted px-3 py-2 font-semibold">
              {open.length ? `${open.length} ${open.length === 1 ? "test" : "tests"} still open: ${open.join(" and ")}` : "All requested reports matched"}
            </output>
          </CardHeader>
          <CardContent className="grid min-w-0 items-start gap-5 md:grid-cols-2">
            <section aria-labelledby="request-title" className="min-w-0">
              <h4 id="request-title" className="text-base font-semibold">Original request</h4>
              <p className="mt-1 text-muted-foreground">Ordered: {requestDate}</p>
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {request.exact.map((test) => (
                  <li key={test} className="py-3"><p className="font-semibold">{test}</p><p className="text-muted-foreground">Matched by test name and order number.</p></li>
                ))}
                {candidate ? (
                  <li className="py-3">
                    <p className="font-semibold">{candidate.requested}</p>
                    <p className="text-muted-foreground">{confirmed ? "Received for this request. Reviewer confirmed the match." : decision === "left-open" ? "Left open by reviewer." : "Awaiting reviewer decision."}</p>
                  </li>
                ) : null}
                {request.missing.map((test) => (
                  <li key={test} className="py-3"><p className="font-semibold">{test}</p><p className="text-muted-foreground">No matching report in the documents provided.</p></li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="reports-title" className="grid min-w-0 gap-3">
              <h4 id="reports-title" className="text-base font-semibold">Incoming report excerpts</h4>
              {isPathology ? (
                <fieldset aria-label="Demo scenario" className="flex min-w-0 flex-wrap gap-2">
                  <Button type="button" className={buttonClass} variant={previousVisit ? "outline" : "default"} aria-pressed={!previousVisit} onClick={() => changeVisit(false)}>Current visit</Button>
                  <Button type="button" className={buttonClass} variant={previousVisit ? "default" : "outline"} aria-pressed={previousVisit} onClick={() => changeVisit(true)}>Previous visit</Button>
                </fieldset>
              ) : null}
              {request.exact.map((test) => (
                <blockquote key={test} className="rounded-md border border-border bg-muted p-3 font-mono text-sm">
                  <p className="font-bold">Test: {test}</p><p>Collected: {requestDate}</p><p>Order: {request.id}</p>
                </blockquote>
              ))}
              {candidate ? (
                <>
                  <blockquote className="rounded-md border border-border bg-muted p-3 font-mono text-sm">
                    <p className="font-bold">Test: {candidate.reported}</p><p>Collected: {olderReport ? "12 November 2026" : requestDate}</p><p>Order: Not provided</p>
                  </blockquote>
                  <p><strong>Possible match: {candidate.requested}.</strong>{" "}{olderReport ? "The report predates this request. It cannot be matched in this demo." : "The report uses a different name and omits the order number. Compare the dates before confirming."}</p>
                  <fieldset aria-label="Report match decision" className="flex min-w-0 flex-wrap gap-2">
                    <Button type="button" className={buttonClass} aria-pressed={confirmed} disabled={olderReport} onClick={() => setDecisions((current) => ({ ...current, [request.id]: "confirmed" }))}>Confirm match</Button>
                    <Button type="button" className={buttonClass} variant="outline" aria-pressed={decision === "left-open"} onClick={() => setDecisions((current) => ({ ...current, [request.id]: "left-open" }))}>Leave open</Button>
                  </fieldset>
                </>
              ) : request.exact.length ? null : <p className="text-muted-foreground">No reports attached to this demo request.</p>}
            </section>
          </CardContent>
        </Card>
      </div>
      <p className="text-sm text-muted-foreground">Matching records receipt only. The demo does not interpret results or mark them clinically reviewed.</p>
      </div>
    </section>
  );
}
