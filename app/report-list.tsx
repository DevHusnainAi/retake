"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteDraft, listDrafts } from "@/lib/local";
import { draftLock } from "@/lib/recorder";
import { formatTime } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { LocalTime } from "./local-time";

/** Recordings that were never saved, without the ones another tab is recording right now. */
async function loadDrafts(): Promise<Draft[]> {
  const locks = await navigator.locks?.query();
  const live = new Set(locks?.held?.map((lock) => lock.name));
  return (await listDrafts()).filter((draft) => !live.has(draftLock(draft.id)));
}

export const RecordLink = ({
  workspaceId,
  className = "btn-big",
}: {
  /** Where the bug goes. Without it, that is "Mine". */
  workspaceId?: string | null;
  className?: string;
}) => (
  <Link
    href={workspaceId ? `/record?workspace=${workspaceId}` : "/record"}
    className={`btn btn-primary ${className}`}
  >
    Record a bug
  </Link>
);

export function UnfinishedList() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  // Private windows can block this storage. The saved reports still show.
  const load = () => loadDrafts().then(setDrafts, console.error);

  useEffect(() => {
    load();
  }, []);

  if (drafts.length === 0) return null;
  return (
    <section aria-label="Unfinished recordings" className="mb-12 flex flex-col gap-3">
      {drafts.map((draft) => (
        <Unfinished
          key={draft.id}
          draft={draft}
          onDelete={() => deleteDraft(draft.id).then(load, console.error)}
        />
      ))}
    </section>
  );
}

function Unfinished({ draft, onDelete }: { draft: Draft; onDelete(): void }) {
  const [asking, setAsking] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-soft px-5 py-4">
      <div className="min-w-0">
        <p className="font-bold wrap-anywhere">
          {asking
            ? "Delete this recording for good?"
            : draft.kind === "retake"
              ? `Unfinished retake of ${draft.title}`
              : draft.title || "Unfinished recording"}
        </p>
        <p className="mt-0.5 text-sm text-muted">
          {formatTime(draft.duration)} long, recorded <LocalTime ms={draft.createdAt} dateOnly />
        </p>
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={asking ? onDelete : () => setAsking(true)}
        >
          {asking ? "Yes, delete" : "Delete"}
        </button>
        {asking ? (
          <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>
            Keep it
          </button>
        ) : (
          <Link href={`/edit/${draft.id}`} className="btn btn-secondary">
            Continue
          </Link>
        )}
      </div>
    </div>
  );
}
