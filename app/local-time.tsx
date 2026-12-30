"use client";

import { useSyncExternalStore } from "react";

/** The time for today, the day for this year, and the year too before that. */
function short(date: Date) {
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return date.toLocaleTimeString(undefined, { timeStyle: "short" });
  const year = date.getFullYear() === now.getFullYear() ? undefined : "numeric";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year });
}

/** A time in the reader's own time zone, which the server does not know. */
export function LocalTime({ ms, dateOnly = false }: { ms: number; dateOnly?: boolean }) {
  const text = useSyncExternalStore(
    () => () => {},
    () => (dateOnly ? new Date(ms).toLocaleDateString(undefined, { dateStyle: "medium" }) : short(new Date(ms))),
    () => "",
  );
  const full = text && new Date(ms).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  return (
    <time className="mono" dateTime={new Date(ms).toISOString()} title={full || undefined}>
      {text}
    </time>
  );
}
