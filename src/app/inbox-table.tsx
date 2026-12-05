"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sortValue, type Direction, type SortKey } from "./inbox-sort";
import { patientFor } from "./patient-fixtures";
import { useReview } from "./review-store";
import { byPriority, openItems } from "./triage";
import { urgencyColor, urgencyLevels, urgencyOf, waitingLabel } from "./urgency";

const sortable: readonly SortKey[] = ["Patient", "Urgency", "Collected", "Status"];

export function InboxTable() {
  const { decisions, signed } = useReview();
  const toReview = byPriority.filter((r) => !signed[r.id]);
  const next = toReview[0];
  // Default order is clinical priority; clicking a column sorts by it instead.
  const [sort, setSort] = useState<{ key: SortKey; direction: Direction } | null>(null);

  const rows = byPriority.map((r) => {
    const open = openItems(r, decisions).length;
    const level = urgencyOf(open, r.waiting);
    return { r, open, level, name: patientFor(r.id)?.name ?? r.patient, collected: r.collected, signed: Boolean(signed[r.id]) };
  });
  const ordered = sort
    ? rows.toSorted((a, b) => {
        const aValue = sortValue(sort.key, a);
        const bValue = sortValue(sort.key, b);
        const order = typeof aValue === "string" ? aValue.localeCompare(bValue as string) : aValue - (bValue as number);
        return sort.direction === "asc" ? order : -order;
      })
    : rows;

  function toggle(key: SortKey) {
    setSort((current) => current?.key === key
      ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
      : { key, direction: key === "Patient" ? "asc" : "desc" });
  }

  const header = (key: SortKey) => {
    const active = sort?.key === key;
    const Icon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
    return (
      <TableHead key={key} aria-sort={!active ? "none" : sort.direction === "asc" ? "ascending" : "descending"}>
        <button type="button" onClick={() => toggle(key)} className="-mx-2 inline-flex min-h-11 items-center gap-1.5 px-2 text-start font-medium focus-visible:outline-2 focus-visible:outline-ring">
          {key}<Icon aria-hidden className="size-3.5 text-muted-foreground" />
        </button>
      </TableHead>
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Inbox</h2>
          <p className="text-sm text-muted-foreground">{byPriority.length} reports received · {toReview.length} to review · {sort ? `sorted by ${sort.key.toLowerCase()}, ${sort.direction === "asc" ? "ascending" : "descending"}` : "most urgent first"}</p>
        </div>
        <Link href={next ? `/review?report=${next.id}` : "/review"} className={buttonVariants({ className: "h-11 px-4" })}>{next ? "Start review" : "Open review"}</Link>
      </div>

      <ul aria-label="Urgency key" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {urgencyLevels.map((level) => (
          <li key={level} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" title={level} style={{ background: urgencyColor[level] }} aria-hidden />
            {level}
          </li>
        ))}
      </ul>

      <Table aria-label="Incoming reports" className="mt-5">
        <TableHeader>
          <TableRow>
            <TableHead>Why it matters</TableHead>
            <TableHead>Report</TableHead>
            {sortable.map(header)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {ordered.map(({ r, open, level, name, signed: done }) => {
            // Once signed, the work is done, so the row shows that rather than a stale level.
            const waiting = open === 0 ? "Ready to sign" : `${waitingLabel(r.waiting)} unsigned`;
            return (
              <TableRow key={r.id} className="relative">
                <TableCell className="font-medium">{r.urgency}</TableCell>
                <TableCell>
                  <Link href={`/review?report=${r.id}`} className="flex min-h-11 items-center after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-ring">{r.title}</Link>
                </TableCell>
                <TableCell>{name}</TableCell>
                <TableCell>
                  <span className={done ? "font-semibold text-muted-foreground" : "font-semibold"} style={done ? undefined : { color: urgencyColor[level] }}>{done ? "Done" : level}</span>
                  <span className="block text-xs tabular-nums text-muted-foreground">{done ? "Signed off" : waiting}</span>
                </TableCell>
                <TableCell className="tabular-nums">{r.collected}</TableCell>
                <TableCell className={done ? "text-muted-foreground" : ""}>{done ? "Signed off" : `${open} to review`}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </>
  );
}
