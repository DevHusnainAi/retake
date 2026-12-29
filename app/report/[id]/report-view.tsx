"use client";

import Link from "next/link";
import { useState } from "react";
import { setVerdict } from "@/app/actions";
import { Header } from "@/app/header";
import { LocalTime } from "@/app/local-time";
import { StatusMark, StatusWord } from "@/app/marks";
import { STATUS_TEXT, statusOf } from "@/lib/report-rules";
import type { FullReport } from "@/lib/reports";
import type { Recording } from "@/lib/types";
import { BugVideo } from "./bug-video";
import { CopyLink, Manage } from "./share";
import { goToEnd, SideBySide, type Player } from "./side-by-side";

export function ReportView({
  report,
  bug,
  retakes,
  children,
}: FullReport & { children: React.ReactNode }) {
  const [openId, setOpenId] = useState<string>();
  /** From pressing "Fixed" until the last number is full. */
  const [filling, setFilling] = useState(false);

  const newest = retakes.at(-1);
  const open = retakes.find((r) => r.id === openId) ?? newest;
  const status = statusOf(report.fixClaimedAt, newest);
  const share = status === "open" && !newest && report.linkOn;

  const recordRetake = (look: string) => (
    <Link href={`/report/${report.id}/retake`} className={look}>
      Record a retake
    </Link>
  );

  return (
    <>
      <Header
        title={report.title}
        note={
          report.fixClaimedAt !== null && (
            <>
              “I fixed it”, said the developer on <LocalTime ms={report.fixClaimedAt} />
            </>
          )
        }
      >
        <StatusWord status={status} fills={filling} />
        {!share && <CopyLink report={report} />}
      </Header>
      <main className="px-4 pb-10 md:px-5">
        {!open ? (
          <BugVideo
            recording={bug}
            action={
              share ? (
                <div className="flex flex-wrap items-center gap-x-5 lg:block">
                  <CopyLink report={report} primary />
                  <p className="mt-2 text-muted max-lg:order-last max-lg:w-full">
                    Send it to whoever can fix this. They don&apos;t need an account.
                  </p>
                  {recordRetake("link lg:mt-1")}
                </div>
              ) : (
                recordRetake("btn btn-primary btn-big w-full")
              )
            }
          />
        ) : (
          <SideBySide
            key={open.id}
            before={bug}
            after={open}
            fixed={open.verdict === "fixed"}
            filling={filling}
            onFilled={() => setFilling(false)}
          >
            {(player) => (
              <Result
                reportId={report.id}
                retake={open}
                player={player}
                next={open.verdict === "still_broken" && open === newest && recordRetake("btn btn-primary")}
                onFill={setFilling}
              />
            )}
          </SideBySide>
        )}

        {open && (
          <section aria-labelledby="history" className="mt-8 max-w-3xl md:mt-12">
            <h2 id="history" className="wide mb-1 text-lg">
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
                        setFilling(false);
                        setOpenId(retake.id);
                      }}
                      className="flex min-h-12 w-full cursor-pointer flex-wrap items-center gap-x-3 rounded-xl px-3 py-2 text-left hover:bg-soft aria-[current]:font-bold"
                    >
                      <StatusMark status={retake.verdict ?? "open"} />
                      <span>Retake {i + 1}</span>
                      <span className="text-sm font-normal text-muted">
                        <LocalTime ms={retake.createdAt} />
                      </span>
                      <span className="ml-auto">
                        {retake.verdict ? STATUS_TEXT[retake.verdict] : "No result yet"}
                      </span>
                    </button>
                  </li>
                ))
                .reverse()}
            </ul>
          </section>
        )}
        <footer className="mt-10 flex flex-wrap justify-between gap-x-10 border-t-2 border-line pt-3 text-sm text-muted">
          <Manage report={report} />
          {children}
        </footer>
      </main>
    </>
  );
}

function Result({
  reportId,
  retake,
  player,
  next,
  onFill,
}: {
  reportId: string;
  retake: Recording;
  player: Player;
  /** What to do about it, when there is something. */
  next: React.ReactNode;
  onFill(filling: boolean): void;
}) {
  const { verdict } = retake;
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function judge(verdict: "fixed" | "still_broken") {
    setSaving(true);
    // Nothing fills until the result is saved and the page has it.
    onFill(verdict === "fixed");
    if (verdict === "fixed") goToEnd(player);
    try {
      await setVerdict(reportId, retake.id, verdict);
      setFailed(false);
    } catch (error) {
      console.error(error);
      onFill(false);
      setFailed(true);
    }
    setSaving(false);
  }

  return (
    <section aria-label="Result">
      <div
        className={`flex flex-wrap items-center gap-x-3 gap-y-1 md:flex-col md:items-start md:gap-3 ${verdict ? "" : "ask"}`}
      >
        <h2 className={`mr-auto ${verdict ? "wide max-md:sr-only md:text-[1.75rem] md:leading-9" : ""}`}>
          {verdict ? STATUS_TEXT[verdict] : "Is it fixed?"}
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 max-md:[&_.btn]:px-3.5">
          {next}
          {verdict !== "fixed" && (
            <button
              type="button"
              className={verdict ? "link" : "btn btn-accent"}
              disabled={saving}
              onClick={() => judge("fixed")}
            >
              {verdict ? "Change to fixed" : "Fixed"}
            </button>
          )}
          {verdict !== "still_broken" && (
            <button
              type="button"
              className={verdict ? "link" : "btn btn-secondary"}
              disabled={saving}
              onClick={() => judge("still_broken")}
            >
              {verdict ? "Change to still broken" : "Still broken"}
            </button>
          )}
        </div>
      </div>
      {failed && (
        <p role="alert" className="mt-2 text-sm font-bold">
          The result was not saved. Try again.
        </p>
      )}
    </section>
  );
}
