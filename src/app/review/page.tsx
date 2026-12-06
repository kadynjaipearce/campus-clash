import { ReportReview } from "../report-review";

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ report?: string | string[]; nav?: string | string[] }> }) {
  const { report, nav } = await searchParams;
  return (
    // The top bar is fixed at h-14 (3.5rem) on desktop.
    <main id="main" className="flex flex-col lg:h-[calc(100dvh-3.5rem)]">
      <ReportReview key={String(report)} initialReport={typeof report === "string" ? report : undefined} navClosed={nav === "closed"} />
    </main>
  );
}
