"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

const buttonClass = "h-auto min-h-11 whitespace-normal transition-none";
const panelClass = "min-w-0 border-2 border-foreground bg-card p-4 text-card-foreground shadow-[4px_4px_0_var(--foreground)] sm:p-5";

export function PathologyDemo() {
  const [previousVisit, setPreviousVisit] = useState(false);
  const [decision, setDecision] = useState<"confirmed" | "left-open" | null>(null);
  const confirmed = decision === "confirmed";
  const collectionDate = previousVisit ? "12 November 2026" : "5 December 2026";

  return (
    <section aria-labelledby="pathology-title" className="mt-10 grid gap-5 border-t-2 border-foreground pt-6">
      <div>
        <p className="font-mono text-xs font-bold tracking-widest uppercase">Synthetic data · Simulated suggestion</p>
        <h2 id="pathology-title" className="mt-2 text-2xl font-bold sm:text-3xl">Pathology reconciliation</h2>
        <p className="mt-1 text-muted-foreground">Check which reports came back for the request.</p>
      </div>

      <fieldset aria-label="Demo scenario" className="flex flex-wrap gap-2">
        <Button type="button" className={buttonClass} variant={previousVisit ? "outline" : "default"} aria-pressed={!previousVisit} onClick={() => { setPreviousVisit(false); setDecision(null); }}>
          Current visit
        </Button>
        <Button type="button" className={buttonClass} variant={previousVisit ? "default" : "outline"} aria-pressed={previousVisit} onClick={() => { setPreviousVisit(true); setDecision(null); }}>
          Previous visit
        </Button>
      </fieldset>

      <output className="border-l-4 border-primary bg-muted px-3 py-2 font-semibold">
        {confirmed ? "1 test still open: HbA1c" : "2 tests still open: Full blood count and HbA1c"}
      </output>

      <div className="grid items-start gap-5 md:grid-cols-2">
        <section aria-labelledby="request-title" className={panelClass}>
          <h3 id="request-title" className="text-lg font-bold">Original request</h3>
          <p className="mt-1 font-mono text-sm">DEMO-101 · 5 December 2026</p>
          <p className="mt-1 text-sm text-muted-foreground">Synthetic patient P-01</p>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            <li className="py-3">
              <p className="font-semibold">Ferritin</p>
              <p className="text-sm text-muted-foreground">Matched by test name and order number.</p>
            </li>
            <li className="py-3">
              <p className="font-semibold">Full blood count</p>
              <p className="text-sm text-muted-foreground">
                {confirmed ? "Received for this request. Reviewer confirmed the match." : decision === "left-open" ? "Left open by reviewer." : "Awaiting reviewer decision."}
              </p>
            </li>
            <li className="py-3">
              <p className="font-semibold">HbA1c</p>
              <p className="text-sm text-muted-foreground">No matching report in the documents provided.</p>
            </li>
          </ul>
        </section>

        <section aria-labelledby="reports-title" className={panelClass}>
          <h3 id="reports-title" className="text-lg font-bold">Incoming report excerpts</h3>
          <p className="mt-1 text-sm text-muted-foreground">Both reports list synthetic patient P-01.</p>
          <blockquote className="mt-4 border border-border bg-muted p-3 font-mono text-sm">
            <p className="font-bold">Test: Ferritin</p>
            <p>Collected: 5 December 2026</p>
            <p>Order: DEMO-101</p>
          </blockquote>
          <blockquote className="mt-3 border border-border bg-muted p-3 font-mono text-sm">
            <p className="font-bold">Test: Complete blood count</p>
            <p>Collected: {collectionDate}</p>
            <p>Order: Not provided</p>
          </blockquote>
          <p className="mt-4 text-sm">
            <strong>Possible match: Full blood count.</strong>{" "}
            {previousVisit ? "The report predates this request. It cannot be matched in this demo." : "The report uses a different name and does not include an order number. Compare the dates before confirming."}
          </p>
          <fieldset aria-label="Blood count match decision" className="mt-3 flex flex-wrap gap-2">
            <Button type="button" className={buttonClass} aria-pressed={confirmed} disabled={previousVisit} onClick={() => setDecision("confirmed")}>
              Confirm match
            </Button>
            <Button type="button" className={buttonClass} variant="outline" aria-pressed={decision === "left-open"} onClick={() => setDecision("left-open")}>
              Leave open
            </Button>
          </fieldset>
        </section>
      </div>

      <p className="text-sm text-muted-foreground">Matching records receipt only. The demo does not interpret results or mark them clinically reviewed.</p>
    </section>
  );
}
