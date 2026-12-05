import { useSyncExternalStore } from "react";

export type Decision = "acknowledged" | "follow-up" | "corrected";
export type Decided = { choice: Decision; note: string };
export type LineNote = { id: string; page: number; first: number; last: number; quote: string; text: string };
export type ReviewState = { decisions: Partial<Record<string, Decided>>; signed: Partial<Record<string, true>>; notes: Partial<Record<string, LineNote[]>> };

// shortcut: review progress lives in this browser's localStorage, move to the database when there are real users.
const KEY = "campus-clash-review";
const empty: ReviewState = { decisions: {}, signed: {}, notes: {} };
const listeners = new Set<() => void>();
let raw: string | null = null;
let cache = empty;

function getReview(): ReviewState {
  const next = localStorage.getItem(KEY);
  if (next !== raw) {
    raw = next;
    cache = next ? { ...empty, ...(JSON.parse(next) as ReviewState) } : empty;
  }
  return cache;
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) onChange(); };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function setReview(update: (state: ReviewState) => ReviewState) {
  localStorage.setItem(KEY, JSON.stringify(update(getReview())));
  listeners.forEach((l) => l());
}

export const useReview = () => useSyncExternalStore(subscribe, getReview, () => empty);
