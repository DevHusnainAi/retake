"use client";

import { DraftList, useDrafts } from "@/app/drafts";

/** Recordings on this device that were never saved. */
export function Unfinished() {
  const { drafts, remove } = useDrafts();
  if (!drafts?.length) return null;
  return (
    <section aria-label="Unfinished recordings" className="mb-12">
      <DraftList drafts={drafts} onDelete={remove} />
    </section>
  );
}
