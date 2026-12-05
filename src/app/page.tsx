import { ReportReview } from "./report-review";

export default function Home() {
  return (
    // The top bar is fixed at h-14 (3.5rem) on desktop.
    <main id="main" className="flex flex-col lg:h-[calc(100dvh-3.5rem)]">
      <ReportReview />
    </main>
  );
}
