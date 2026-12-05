import { noteChecks, type Item } from "./note-checks";
import { reports, type Report } from "./report-fixtures";

export const key = (reportId: string, itemId: string) => `${reportId}:${itemId}`;
export const itemsOf = (r: Report): readonly Item[] => [...r.findings, ...(noteChecks[r.id] ?? [])];
export const byPriority = reports.toSorted((a, b) => a.priority - b.priority);
export const openItems = (r: Report, decisions: Partial<Record<string, unknown>>) => itemsOf(r).filter((f) => !decisions[key(r.id, f.id)]);
