"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteDraft, listDrafts } from "@/lib/local";
import { draftLock } from "@/lib/recorder";
import type { LibraryRow } from "@/lib/reports";
import { formatTime } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { LocalTime } from "./local-time";
import { StatusWord } from "./marks";

/** Recordings that were never saved, without the ones another tab is recording right now. */
async function loadDrafts(): Promise<Draft[]> {
  const locks = await navigator.locks?.query();
  const live = new Set(locks?.held?.map((lock) => lock.name));
  return (await listDrafts()).filter((draft) => !live.has(draftLock(draft.id)));
}

const RecordLink = () => (
  <Link href="/record" className="btn btn-primary btn-big">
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

  if (reports.length === 0) {
    return (
      <>
        {unfinished}
        <div>
          <h1 className="title">No bugs recorded yet</h1>
          <p className="mt-4 mb-8 max-w-prose text-lg text-pretty text-muted">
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 md:mb-10">
        <h1 className="title">Reports</h1>
        <RecordLink />
      </div>
      <ul className="divide-y-2 divide-line border-y-2 border-line">
        {reports.map((report) => (
          <li key={report.id}>
            <Link
              href={`/report/${report.id}`}
              className="group grid items-start gap-x-6 gap-y-1.5 py-4 md:grid-cols-[11rem_minmax(0,1fr)_auto] md:py-5"
            >
              <StatusWord status={report.status} />
              <span className="text-lg leading-6 font-bold text-pretty wrap-anywhere group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                {report.title}
              </span>
              <span className="text-sm leading-6 text-muted">
                {report.fixClaimedAt !== null ? (
                  <>
                    Since <LocalTime ms={report.fixClaimedAt} />
                  </>
                ) : (
                  <>
                    Recorded <LocalTime ms={report.createdAt} dateOnly />
                  </>
                )}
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
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-dashed border-muted px-5 py-4">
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
