import { clinicalNotes, noteChecks, type Item } from "./note-checks";
import { reports, type Report } from "./report-fixtures";
import { byPriority } from "./triage";

// Puts an uploaded report at the top of the lists every page reads from, so /review opens it like a fixture.
// shortcut: it lives in this tab's memory and its PDF in a blob URL, so a reload loses it. Store both once there is a database.
export function addUpload(report: Report, checks: readonly Item[], note: string) {
  (reports as Report[]).unshift(report);
  (byPriority as Report[]).unshift(report);
  noteChecks[report.id] = checks;
  if (note) clinicalNotes[report.id] = note;
}
