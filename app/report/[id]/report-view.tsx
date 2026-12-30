"use client";

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { setVerdict } from "@/app/actions";
import { deleteReply, replyToReport } from "@/app/reply-actions";
import { STATUS_TEXT, statusOf } from "@/lib/report-rules";
import type { FullReport } from "@/lib/reports";
import type { Reply, Story as SavedStory } from "@/lib/story";
import type { PlayerHandle } from "@/lib/use-player-handle";
import { BugVideo } from "./bug-video";
import { ReplyField } from "./reply-field";
import { ReportPage } from "./report-page";
import { CopyLink, Manage } from "./share";
import { goToEnd, SideBySide, type Player } from "./side-by-side";
import { Story, storyOf } from "./story";
import { useReplies } from "./use-replies";

type Judged = { id: string; verdict: "fixed" | "still_broken" };

/** The report as it will be once this result is saved. */
function withResult({ report, bug, retakes }: FullReport, { id, verdict }: Judged): FullReport {
  return {
    report: id === retakes.at(-1)?.id ? { ...report, fixClaimedAt: null } : report,
    bug,
    retakes: retakes.map((r) => (r.id === id ? { ...r, verdict } : r)),
  };
}

export function ReportView({
  story,
  memberName,
  children,
  ...saved
}: FullReport & {
  story: SavedStory;
  /** Their name in the workspace, for replies. */
  memberName?: string;
  children: React.ReactNode;
}) {
  // A result shows at once and is saved behind that. If saving fails, React goes back to `saved`.
  const [{ report, bug, retakes }, showResult] = useOptimistic(saved, withResult);
  const [saving, startSaving] = useTransition();
  /** The retake whose result was not saved. */
  const [failedId, setFailedId] = useState<string>();
  const [openId, setOpenId] = useState<string>();
  /** From pressing "Fixed" until the last number is full. */
  const [filling, setFilling] = useState(false);
  const player = useRef<PlayerHandle>(null);
  const { replies, send, remove } = useReplies(story.replies, {
    fromLink: false,
    send: (reply) => replyToReport(saved.report.id, reply),
    remove: (replyId) => deleteReply(saved.report.id, replyId),
  });

  const newest = retakes.at(-1);
  const open = retakes.find((r) => r.id === openId) ?? newest;
  const openNumber = open ? retakes.indexOf(open) + 1 : null;
  /** The retake a reply opens. One from before the first retake fits beside each of them. */
  const retakeOf = ({ retake }: Reply) => (retake === null ? open : retakes[retake - 1]);
  const marked = replies.filter((reply) => retakeOf(reply) === open);
  const status = statusOf(report.fixClaimedAt, newest);
  const share = status === "open" && !newest && report.linkOn;

  function judge(id: string, verdict: Judged["verdict"], player: Player) {
    setFailedId(undefined);
    setFilling(verdict === "fixed");
    if (verdict === "fixed") goToEnd(player);
    startSaving(async () => {
      showResult({ id, verdict });
      try {
        await setVerdict(report.id, id, verdict);
      } catch (error) {
        console.error(error);
        setFailedId(id);
        setFilling(false);
      }
    });
  }

  function show(id: string | undefined) {
    setFilling(false);
    setOpenId(id);
  }

  function jump(reply: Reply) {
    // The player of another retake has to be there before it can jump.
    flushSync(() => show(retakeOf(reply)?.id));
    player.current?.show(reply);
    scrollTo(0, 0);
  }

  const recordRetake = (look: string) => (
    <Link href={`/report/${report.id}/retake`} className={look}>
      Record a retake
    </Link>
  );

  return (
    <ReportPage
      title={report.title}
      status={status}
      filling={filling}
      tools={!share && <CopyLink report={report} />}
    >
      {!open ? (
        <BugVideo
          recording={bug}
          handle={player}
          replies={marked}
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
          handle={player}
          replies={marked}
        >
          {(player) => (
            <Result
              verdict={open.verdict}
              saving={saving}
              failed={failedId === open.id}
              next={open.verdict === "still_broken" && open === newest && recordRetake("btn btn-primary")}
              onJudge={(verdict) => judge(open.id, verdict, player)}
            />
          )}
        </SideBySide>
      )}
      <Story
        events={storyOf({ ...story, retakes, replies }, (reply) => [bug, retakeOf(reply) ?? bug])}
        open={open?.id}
        onOpen={retakes.length > 1 ? show : undefined}
        onJump={jump}
        onDelete={remove}
      >
        <ReplyField player={player} retake={openNumber} memberName={memberName} onSend={send} />
      </Story>
      <footer className="mt-8 flex flex-wrap justify-between gap-x-10 text-sm text-muted">
        <Manage report={report} />
        {children}
      </footer>
    </ReportPage>
  );
}

function Result({
  verdict,
  saving,
  failed,
  next,
  onJudge,
}: {
  verdict: Judged["verdict"] | undefined;
  saving: boolean;
  failed: boolean;
  /** What to do about it, when there is something. */
  next: React.ReactNode;
  onJudge(verdict: Judged["verdict"]): void;
}) {
  return (
    <section aria-label="Result">
      <div className="flex items-center gap-3">
        <h2 className={verdict ? "sr-only" : "text-muted max-md:sr-only"}>
          {verdict ? STATUS_TEXT[verdict] : "Is it fixed?"}
        </h2>
        <div className="flex items-center gap-x-2.5 max-md:w-full max-md:[&_.btn]:flex-1 md:gap-x-3">
          {next}
          {verdict !== "fixed" && (
            <button
              type="button"
              className={verdict ? "link text-muted" : "btn btn-secondary"}
              disabled={saving}
              onClick={() => onJudge("fixed")}
            >
              {verdict ? "Change to fixed" : "Fixed"}
            </button>
          )}
          {verdict !== "still_broken" && (
            <button
              type="button"
              className={verdict ? "link text-muted" : "btn btn-secondary"}
              disabled={saving}
              onClick={() => onJudge("still_broken")}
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
