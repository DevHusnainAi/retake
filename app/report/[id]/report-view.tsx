"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getReport, listRecordings, setVerdict } from "@/lib/local";
import type { Recording, Report } from "@/lib/types";
import { StatusMark } from "../../marks";
import { BugVideo } from "./bug-video";
import { LookA } from "./look-a";
import { LookB } from "./look-b";
import { SideBySide } from "./side-by-side";

/** Retakes are oldest first, so a retake's number never changes. */
type Loaded = { report: Report; bug: Recording; retakes: Recording[] };
type Verdict = NonNullable<Recording["verdict"]>;

const verdictText = { fixed: "Fixed", still_broken: "Still broken" };

async function loadReport(id: string): Promise<Loaded | "missing"> {
  const [report, recordings] = await Promise.all([getReport(id), listRecordings(id)]);
  const bug = recordings.find((r) => r.kind === "bug");
  if (!report || !bug) return "missing";
  return { report, bug, retakes: recordings.filter((r) => r.kind === "retake") };
}

function Message({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-panel p-6 sm:p-10">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 mb-6 max-w-prose text-muted">{text}</p>
      {children}
    </div>
  );
}

export function ReportView({ id, look }: { id: string; look?: "a" | "b" }) {
  const [data, setData] = useState<Loaded | "loading" | "missing" | "error">("loading");
  const [openId, setOpenId] = useState<string>();
  const [saveFailed, setSaveFailed] = useState(false);

  const load = useCallback(
    () =>
      loadReport(id).then(setData, (error) => {
        console.error(error);
        setData("error");
      }),
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  if (data === "loading") {
    return (
      <p role="status" className="text-muted">
        Loading this report…
      </p>
    );
  }

  if (data === "missing") {
    return (
      <Message
        title="This report is not here"
        text="Reports stay in the browser they were recorded in. This one may be in another browser, or its site data was cleared."
      >
        <Link href="/" className="btn btn-primary">
          See your reports
        </Link>
      </Message>
    );
  }

  if (data === "error") {
    return (
      <Message
        title="This report did not load"
        text="Retake keeps reports in this browser's storage and could not open it. Private windows and blocked site data can cause this."
      >
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setData("loading");
            load();
          }}
        >
          Try again
        </button>
      </Message>
    );
  }

  const { report, bug, retakes } = data;
  const newest = retakes.at(-1);
  const open = retakes.find((r) => r.id === openId) ?? newest;
  const fixed = newest?.verdict === "fixed";

  async function judge(recording: Recording, verdict: Verdict) {
    try {
      await setVerdict(recording.id, verdict);
      setSaveFailed(false);
      setData({
        report,
        bug,
        retakes: retakes.map((r) => (r.id === recording.id ? { ...r, verdict } : r)),
      });
    } catch (error) {
      console.error(error);
      setSaveFailed(true);
    }
  }

  const recordRetake = (
    <Link href={`/report/${id}/retake`} className="btn btn-primary">
      Record a retake
    </Link>
  );

  const result = open && (
    <section aria-label="Result">
      <h2 className="text-lg font-semibold">
        {open.verdict ? verdictText[open.verdict] : "Is it fixed?"}
      </h2>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {open.verdict === "still_broken" && open === newest && recordRetake}
        {open.verdict !== "fixed" && (
          <button
            type="button"
            className={`btn ${open.verdict ? "btn-secondary" : "btn-primary"}`}
            onClick={() => judge(open, "fixed")}
          >
            {open.verdict ? "Change to fixed" : "Fixed"}
          </button>
        )}
        {open.verdict !== "still_broken" && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => judge(open, "still_broken")}
          >
            {open.verdict ? "Change to still broken" : "Still broken"}
          </button>
        )}
      </div>
      {saveFailed && (
        <p role="alert" className="mt-3 text-sm">
          The result was not saved. Try again.
        </p>
      )}
    </section>
  );

  const history = open && (
    <section aria-labelledby="history" className="mt-8">
      <h2 id="history" className="mb-2 font-semibold">
        Retakes
      </h2>
      <ul className="-mx-3">
        {retakes
          .map((retake, i) => (
            <li key={retake.id}>
              <button
                type="button"
                aria-current={retake === open || undefined}
                onClick={() => {
                  setSaveFailed(false);
                  setOpenId(retake.id);
                }}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-panel aria-[current]:bg-panel"
              >
                <span className={retake === open ? "font-semibold" : ""}>Retake {i + 1}</span>
                <time
                  dateTime={new Date(retake.createdAt).toISOString()}
                  className="text-sm text-muted"
                >
                  {new Date(retake.createdAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
                <span className="ml-auto text-sm">
                  {retake.verdict ? verdictText[retake.verdict] : "No result yet"}
                </span>
              </button>
            </li>
          ))
          .reverse()}
      </ul>
    </section>
  );

  if (look && open) {
    const Look = look === "a" ? LookA : LookB;
    return (
      <Look
        key={open.id}
        before={bug}
        after={open}
        title={report.title}
        fixed={fixed}
        result={result}
        history={history}
      />
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-2">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words sm:text-3xl">
          {report.title}
        </h1>
        <p className="flex gap-2 font-medium sm:mt-1.5">
          <StatusMark fixed={fixed} />
          {fixed ? "Fixed" : "Open"}
        </p>
      </div>

      {!open ? (
        <BugVideo recording={bug} action={recordRetake} />
      ) : (
        <SideBySide key={open.id} before={bug} after={open}>
          {result}
          {history}
        </SideBySide>
      )}
    </>
  );
}
