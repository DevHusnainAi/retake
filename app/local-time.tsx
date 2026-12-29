"use client";

import { useSyncExternalStore } from "react";

/** A time in the reader's own time zone, which the server does not know. */
export function LocalTime({ ms, dateOnly = false }: { ms: number; dateOnly?: boolean }) {
  const text = useSyncExternalStore(
    () => () => {},
    () =>
      new Date(ms).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: dateOnly ? undefined : "short",
      }),
    () => "",
  );
  return <time dateTime={new Date(ms).toISOString()}>{text}</time>;
}
