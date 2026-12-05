import { InvestigationsInbox } from "./pathology-demo";

export default function Home() {
  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl leading-tight font-bold tracking-tight">Campus Clash</h1>
            <p className="text-sm text-muted-foreground">Humans in the loop</p>
          </div>
          <p className="rounded-md border border-border bg-muted px-2.5 py-1.5 font-mono text-xs">Synthetic data · Simulated suggestions</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-10">
        <InvestigationsInbox />
      </main>
    </>
  );
}
