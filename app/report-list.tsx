"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isFixed, listReports } from "@/lib/local";
import type { Report } from "@/lib/types";
import { StatusMark } from "./marks";

type Row = Report & { fixed: boolean };

async function loadRows(): Promise<Row[]> {
  const reports = await listReports();
  return Promise.all(reports.map(async (r) => ({ ...r, fixed: await isFixed(r.id) })));
}

const RecordLink = () => (
  <Link href="/record" className="btn btn-primary">
    Record a bug
  </Link>
);

export function ReportList() {
  const [reports, setReports] = useState<Row[] | "loading" | "error">("loading");

  const load = () =>
    loadRows().then(setReports, (error) => {
      console.error(error);
      setReports("error");
    });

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

  if (reports.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-panel p-6 sm:p-10">
        <h1 className="text-2xl font-semibold tracking-tight">No bugs recorded yet</h1>
        <p className="mt-2 mb-6 max-w-prose text-muted">
          Record one and mark each step. When it&apos;s fixed, record the same steps again and watch
          both side by side.
        </p>
        <RecordLink />
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <RecordLink />
      </div>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {reports.map((report) => (
          <li key={report.id} className="flex items-start gap-3 px-5 py-4">
            <StatusMark fixed={report.fixed} />
            <div className="min-w-0">
              <p className="font-medium break-words">{report.title}</p>
              <p className="mt-0.5 text-sm text-muted">
                {report.fixed ? "Fixed" : "Open"}, recorded{" "}
                <time dateTime={new Date(report.createdAt).toISOString()}>
                  {new Date(report.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
                </time>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
