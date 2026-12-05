"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { patientFor } from "./patient-fixtures";
import { useReview } from "./review-store";
import { byPriority, openItems } from "./triage";
import { urgencyColor, urgencyOf, waitingLabel } from "./urgency";

export function InboxTable() {
  const { decisions, signed } = useReview();
  const toReview = byPriority.filter((r) => !signed[r.id]);
  const next = toReview[0];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Inbox</h2>
          <p className="text-sm text-muted-foreground">{byPriority.length} reports received · {toReview.length} to review · most urgent first</p>
        </div>
        <Link href={next ? `/review?report=${next.id}` : "/review"} className={buttonVariants({ className: "h-11 px-4" })}>{next ? "Start review" : "Open review"}</Link>
      </div>

      <Table aria-label="Incoming reports" className="mt-5">
        <TableHeader>
          <TableRow>
            <TableHead>Why it matters</TableHead>
            <TableHead>Report</TableHead>
            <TableHead>Patient</TableHead>
            <TableHead>Urgency</TableHead>
            <TableHead>Collected</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {byPriority.map((r) => {
            const open = openItems(r, decisions).length;
            const patient = patientFor(r.id);
            const level = urgencyOf(open, r.waiting);
            // Once signed, the work is done, so the row shows that rather than a stale level.
            const waiting = open === 0 ? "Ready to sign" : `${waitingLabel(r.waiting)} unsigned`;
            return (
              <TableRow key={r.id} className="relative">
                <TableCell className="font-medium">{r.urgency}</TableCell>
                <TableCell>
                  <Link href={`/review?report=${r.id}`} className="flex min-h-11 items-center after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-ring">{r.title}</Link>
                </TableCell>
                <TableCell>{patient?.name ?? r.patient}</TableCell>
                <TableCell>
                  <span className={signed[r.id] ? "font-semibold text-muted-foreground" : "font-semibold"} style={signed[r.id] ? undefined : { color: urgencyColor[level] }}>{signed[r.id] ? "Done" : level}</span>
                  <span className="block text-xs tabular-nums text-muted-foreground">{signed[r.id] ? "Signed off" : waiting}</span>
                </TableCell>
                <TableCell className="tabular-nums">{r.collected}</TableCell>
                <TableCell className={signed[r.id] ? "text-muted-foreground" : ""}>{signed[r.id] ? "Signed off" : `${open} to review`}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </>
  );
}
