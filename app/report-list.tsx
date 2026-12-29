"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteDraft, isFixed, listDrafts, listReports } from "@/lib/local";
import { draftLock } from "@/lib/recorder";
import { formatTime } from "@/lib/steps";
import type { Draft, Report } from "@/lib/types";
import { StatusMark } from "./marks";

type Row = Report & { fixed: boolean };

async function loadRows(): Promise<Row[]> {
  const reports = await listReports();
  return Promise.all(reports.map(async (r) => ({ ...r, fixed: await isFixed(r.id) })));
}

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

export function ReportList() {
  const [reports, setReports] = useState<Row[] | "loading" | "error">("loading");
  const [drafts, setDrafts] = useState<Draft[]>([]);

  const load = () =>
    Promise.all([loadRows(), loadDrafts()]).then(
      ([rows, unfinished]) => {
        setReports(rows);
        setDrafts(unfinished);
      },
      (error) => {
        console.error(error);
        setReports("error");
      },
    );

  useEffect(() => {
    load();
  }, []);

  if (reports === "loading") {
    return (
      <p role="status" className="text-muted">
        Loading your reports…
      </p>
    );
  }

  if (reports === "error") {
    return (
      <div role="alert" className="rounded-2xl border border-line bg-panel p-6 sm:p-10">
        <h1 className="text-2xl font-semibold tracking-tight">Your reports did not load</h1>
        <p className="mt-2 mb-6 max-w-prose text-muted">
          Retake keeps reports in this browser&apos;s storage and could not open it. Private windows
          and blocked site data can cause this.
        </p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setReports("loading");
            load();
          }}
        >
          Try again
        </button>
      </div>
    );
  }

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
              <StatusMark fixed={report.fixed} />
              <span className="min-w-0">
                <span className="block font-medium break-words">{report.title}</span>
                <span className="mt-0.5 block text-sm text-muted">
                  {report.fixed ? "Fixed" : "Open"}, recorded <DateText ms={report.createdAt} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

const DateText = ({ ms }: { ms: number }) => (
  <time dateTime={new Date(ms).toISOString()}>
    {new Date(ms).toLocaleDateString(undefined, { dateStyle: "medium" })}
  </time>
);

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
          {formatTime(draft.duration)} long, recorded <DateText ms={draft.createdAt} />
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
