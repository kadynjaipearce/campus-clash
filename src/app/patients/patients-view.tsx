"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { patients } from "@/app/patient-fixtures";
import { reports } from "@/app/report-fixtures";
import { useReview } from "@/app/review-store";

const filters = ["Pending", "All patients"] as const;

export function PatientsView() {
  const { signed } = useReview();
  const [filter, setFilter] = useState<(typeof filters)[number]>("Pending");
  const [query, setQuery] = useState("");
  const pendingOf = (reportIds: readonly string[]) => reportIds.filter((id) => !signed[id]);
  // A row opens the first report still to review, or the patient's first report when all are done.
  const firstReportOf = (reportIds: readonly string[]) => pendingOf(reportIds)[0] ?? reportIds[0];
  const search = query.trim().toLowerCase();
  const visible = patients
    .filter((p) => filter === "All patients" || pendingOf(p.reportIds).length > 0)
    .filter((p) => !search || p.name.toLowerCase().includes(search) || p.id.toLowerCase().includes(search))
    .toSorted((a, b) => pendingOf(b.reportIds).length - pendingOf(a.reportIds).length);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="patients-title" className="text-2xl font-semibold tracking-tight">Patients</h2>
          <p className="text-sm text-muted-foreground">{visible.length} {visible.length === 1 ? "patient" : "patients"} shown · reports to review first</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="patient-search">Search patients</label>
          <Input id="patient-search" type="search" placeholder="Search by name or ID" value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 w-56 max-w-full" />
          <fieldset aria-label="Patient filter" className="flex gap-1">
            {filters.map((item) => (
              <Button key={item} type="button" variant={filter === item ? "secondary" : "ghost"} aria-pressed={filter === item} className="h-11 transition-none" onClick={() => setFilter(item)}>{item}</Button>
            ))}
          </fieldset>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border bg-card shadow-xs">
      <Table aria-label="Patients" className="[&_td:first-child]:pl-4 [&_th:first-child]:pl-4">
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead>Patient</TableHead>
            <TableHead>Reports</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-muted-foreground">No patients match &ldquo;{query.trim()}&rdquo;.</TableCell>
            </TableRow>
          ) : visible.map((p) => {
            const pending = pendingOf(p.reportIds);
            const first = firstReportOf(p.reportIds);
            return (
              <TableRow key={p.id} className={first ? "relative cursor-pointer hover:bg-muted focus-within:bg-muted" : undefined}>
                <TableCell>
                  <p className="font-medium">
                    {first ? (
                      <Link href={`/review?report=${first}`} className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring after:absolute after:inset-0">{p.name}</Link>
                    ) : p.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{p.id} · {p.sex}, {p.age}</p>
                </TableCell>
                <TableCell>
                  {p.reportIds.length ? p.reportIds.map((id) => (
                    <Link key={id} href={`/review?report=${id}`} className="relative z-10 inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{reports.find((r) => r.id === id)?.title}</Link>
                  )) : <span className="text-muted-foreground">None</span>}
                </TableCell>
                <TableCell className={pending.length ? "" : "text-muted-foreground"}>{pending.length ? `${pending.length} ${pending.length === 1 ? "report" : "reports"} to review` : "Up to date"}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      </div>
    </>
  );
}
