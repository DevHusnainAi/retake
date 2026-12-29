"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteDraft, listDrafts } from "@/lib/local";
import { draftLock } from "@/lib/recorder";
import { STATUS_TEXT } from "@/lib/report-rules";
import type { LibraryRow } from "@/lib/reports";
import { formatTime } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { LocalTime } from "./local-time";
import { StatusMark } from "./marks";

/** Recordings that were never saved, without the ones another tab is recording right now. */
async function loadDrafts(): Promise<Draft[]> {
  const locks = await navigator.locks?.query();
  const live = new Set(locks?.held?.map((lock) => lock.name));
  return (await listDrafts()).filter((draft) => !live.has(draftLock(draft.id)));
}

const RecordLink = () => (
  <Link href="/record" className="btn btn-primary">
    Record a bug
  </Link>
);

export function ReportList({ reports }: { reports: LibraryRow[] }) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  // Private windows can block this storage. The saved reports still show.
  const load = () => loadDrafts().then(setDrafts, console.error);

  useEffect(() => {
    load();
  }, []);

  const unfinished = drafts.length > 0 && (
    <section aria-label="Unfinished recordings" className="mb-8 flex flex-col gap-3">
      {drafts.map((draft) => (
        <Unfinished
          key={draft.id}
          draft={draft}
          onDelete={() => deleteDraft(draft.id).then(load, console.error)}
        />
      ))}
    </section>
  );

  if (reports.length === 0) {
    return (
      <>
        {unfinished}
        <div className="rounded-2xl border border-line bg-panel p-6 sm:p-10">
          <h1 className="text-2xl font-semibold tracking-tight">No bugs recorded yet</h1>
          <p className="mt-2 mb-6 max-w-prose text-muted">
            Record one and mark each step. When it&apos;s fixed, record the same steps again and watch
            both side by side.
          </p>
          <RecordLink />
        </div>
      </>
    );
  }

  return (
    <>
      {unfinished}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <RecordLink />
      </div>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {reports.map((report) => (
          <li key={report.id} className="first:*:rounded-t-2xl last:*:rounded-b-2xl">
            <Link
              href={`/report/${report.id}`}
              className="flex items-start gap-3 px-5 py-4 hover:bg-background"
            >
              <StatusMark status={report.status} />
              <span className="min-w-0">
                <span className="block font-medium break-words">{report.title}</span>
                <span className="mt-0.5 block text-sm text-muted">
                  {STATUS_TEXT[report.status]}
                  {report.fixClaimedAt !== null && (
                    <>
                      {" "}
                      since <LocalTime ms={report.fixClaimedAt} />
                    </>
                  )}
                  , recorded <LocalTime ms={report.createdAt} dateOnly />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function Unfinished({ draft, onDelete }: { draft: Draft; onDelete(): void }) {
  const [asking, setAsking] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-muted px-5 py-4">
      <div className="min-w-0">
        <p className="font-medium break-words">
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
