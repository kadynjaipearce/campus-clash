import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { reports } from "../report-fixtures";

export default function InboxPage() {
  const flagged = reports.filter((r) => r.findings.some((f) => f.flag)).length;

  return (
    <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Inbox</h2>
          <p className="text-sm text-muted-foreground">{reports.length} reports received · {flagged} with lab flags</p>
        </div>
        <Link href="/" className={buttonVariants({ className: "h-11 px-4" })}>Start review</Link>
      </div>

      <Table aria-label="Incoming reports" className="mt-5">
        <TableHeader>
          <TableRow>
            <TableHead>Report</TableHead>
            <TableHead>Order</TableHead>
            <TableHead className="hidden sm:table-cell">Collected</TableHead>
            <TableHead className="hidden md:table-cell">Ordered tests</TableHead>
            <TableHead>Lab flags</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reports.map((r) => {
            const flags = r.findings.filter((f) => f.flag).length;
            return (
              <TableRow key={r.id} className="relative">
                <TableCell>
                  <Link href={`/?report=${r.id}`} className="flex min-h-11 items-center font-medium after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-ring">{r.title}</Link>
                </TableCell>
                <TableCell className="tabular-nums">{r.order}</TableCell>
                <TableCell className="hidden sm:table-cell">{r.collected}</TableCell>
                <TableCell className="hidden max-w-72 truncate md:table-cell">{r.ordered}</TableCell>
                <TableCell>{flags ? <span className="rounded-full border border-primary px-2 py-0.5 text-xs font-medium">{flags} flagged</span> : <span className="text-sm text-muted-foreground">None</span>}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </main>
  );
}
