import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { patientFor } from "../patient-fixtures";
import { summaries } from "../summaries";
import { byPriority } from "../triage";

export default function SummaryPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Summary</h2>
          <p className="text-sm text-muted-foreground">
            What the model made of each report · most urgent first · {byPriority.length} reports
          </p>
        </div>
      </div>

      <ul aria-label="Report summaries" className="mt-5 grid gap-3">
        {byPriority.map((r) => (
          <li key={r.id}>
            <Card size="sm">
              <CardHeader>
                <CardTitle>{r.title}</CardTitle>
                <CardDescription>
                  {patientFor(r.id)?.name ?? r.patient} · {r.order} · collected {r.collected}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3">
                <p className="text-sm font-medium">{r.urgency}</p>
                <p>{summaries[r.id]}</p>
                <Link
                  href={`/review?report=${r.id}`}
                  aria-label={`Open ${r.title} in review`}
                  className={buttonVariants({ variant: "outline", className: "h-11 w-fit" })}
                >
                  Open in review
                </Link>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </main>
  );
}
