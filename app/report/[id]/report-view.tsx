"use client";

import Link from "next/link";
import { useState } from "react";
import { setVerdict } from "@/app/actions";
import { LocalTime } from "@/app/local-time";
import { StatusLine } from "@/app/marks";
import { STATUS_TEXT, statusOf } from "@/lib/report-rules";
import type { FullReport } from "@/lib/reports";
import type { Recording } from "@/lib/types";
import { BugVideo } from "./bug-video";
import { CopyLink, Manage } from "./share";
import { SideBySide } from "./side-by-side";

export function ReportView({ report, bug, retakes }: FullReport) {
  const [openId, setOpenId] = useState<string>();
  const [saveFailed, setSaveFailed] = useState(false);

  const newest = retakes.at(-1);
  const open = retakes.find((r) => r.id === openId) ?? newest;
  const status = statusOf(report.fixClaimedAt, newest);

  async function judge(recording: Recording, verdict: "fixed" | "still_broken") {
    try {
      await setVerdict(report.id, recording.id, verdict);
      setSaveFailed(false);
    } catch (error) {
      console.error(error);
      setSaveFailed(true);
    }
  }

  const recordRetake = (
    <Link
      href={`/report/${report.id}/retake`}
      className={`btn ${status === "open" ? "btn-secondary" : "btn-primary"}`}
    >
      Record a retake
    </Link>
  );

  return (
    <>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words sm:text-3xl">
          {report.title}
        </h1>
        <CopyLink report={report} primary={status === "open" && !newest} />
      </div>
      <div className="mb-6">
        <StatusLine status={status}>
          {report.fixClaimedAt !== null && (
            <span className="font-normal text-muted">
              , said the developer on <LocalTime ms={report.fixClaimedAt} />
            </span>
          )}
        </StatusLine>
      </div>

      {!open ? (
        <BugVideo recording={bug} action={recordRetake} />
      ) : (
        <SideBySide key={open.id} before={bug} after={open}>
          <section aria-label="Result">
            <h2 className="text-lg font-semibold">
              {open.verdict ? STATUS_TEXT[open.verdict] : "Is it fixed?"}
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
                      <span className="text-sm text-muted">
                        <LocalTime ms={retake.createdAt} />
                      </span>
                      <span className="ml-auto text-sm">
                        {retake.verdict ? STATUS_TEXT[retake.verdict] : "No result yet"}
                      </span>
                    </button>
                  </li>
                ))
                .reverse()}
            </ul>
          </section>
        </SideBySide>
      )}
      <Manage report={report} />
    </>
  );
}
