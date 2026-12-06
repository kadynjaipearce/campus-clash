export type Urgency = "Critical" | "High" | "Medium" | "Low";

// Results still to review plus days waiting without sign-off. More of either raises the level.
const floors: readonly (readonly [Urgency, number])[] = [["Critical", 10], ["High", 6], ["Medium", 3]];

export const urgencyOf = (open: number, waiting: number): Urgency => floors.find(([, floor]) => open + waiting >= floor)?.[0] ?? "Low";

export const waitingLabel = (days: number) => days === 0 ? "Today" : days === 1 ? "1 day" : `${days} days`;

// shortcut: these thresholds and the waiting days seeded in report-fixtures are demo values.
// Replace with the practice's SLA rules and real received timestamps when ingest is built.
export const urgencyColor: Record<Urgency, string> = {
  Critical: "var(--mark-flag)",
  High: "var(--primary)",
  Medium: "var(--foreground)",
  Low: "var(--muted-foreground)",
};

export const urgencyLevels: readonly Urgency[] = ["Critical", "High", "Medium", "Low"];
