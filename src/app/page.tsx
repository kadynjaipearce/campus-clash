import { ReportReview } from "./report-review";

export default function Home() {
  return (
    // shortcut: 69px is the one-row top bar height on desktop, measure it if the bar changes.
    <main id="main" className="flex flex-col lg:h-[calc(100dvh-69px)]">
      <ReportReview />
    </main>
  );
}
