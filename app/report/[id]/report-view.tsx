"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { setVerdict } from "@/app/actions";
import { deleteReply, replyToReport } from "@/app/reply-actions";
import { statusOf } from "@/lib/report-rules";
import type { Pin } from "@/lib/reply-rules";
import type { FullReport } from "@/lib/reports";
import type { Story as SavedStory } from "@/lib/story";
import type { PlayerHandle } from "@/lib/use-player-handle";
import { BugVideo } from "./bug-video";
import { ReplyField } from "./reply-field";
import { MoreMenu } from "./more-menu";
import { OwnerNext, type Verdict } from "./owner-next";
import { ReportPage } from "./report-page";
import { CopyLink } from "./share";
import { SideBySide } from "./side-by-side";
import { Story, storyOf } from "./story";
import { useReplies } from "./use-replies";

type Judged = { id: string; verdict: Verdict; verdictAt: number };

/** The report as it will be once this result is saved. */
function withResult({ report, bug, retakes }: FullReport, { id, ...result }: Judged): FullReport {
  return {
    report: id === retakes.at(-1)?.id ? { ...report, fixClaimedAt: null } : report,
    bug,
    retakes: retakes.map((r) => (r.id === id ? { ...r, ...result } : r)),
  };
}

export function ReportView({
  story,
  signedIn,
  name,
  canRename,
  children,
  ...saved
}: FullReport & {
  story: SavedStory;
  signedIn: boolean;
  /** Under their replies, once it is known. */
  name?: string;
  canRename: boolean;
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
  const retakeOf = ({ retake }: Pin) => (retake === null ? open : retakes[retake - 1]);
  const marked = replies.filter((reply) => retakeOf(reply) === open);
  const status = statusOf(report.fixClaimedAt, newest);

  function judge(verdict: Verdict) {
    const { id } = open!;
    setFailedId(undefined);
    setFilling(verdict === "fixed");
    if (verdict === "fixed") player.current?.toEnd();
    startSaving(async () => {
      showResult({ id, verdict, verdictAt: Date.now() });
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

  function jump(reply: Pin) {
    // The player of another retake has to be there before it can jump.
    flushSync(() => show(retakeOf(reply)?.id));
    player.current?.show(reply);
    if (reply.seconds !== null) scrollTo(0, 0);
  }

  const next = (
    <OwnerNext
      report={report}
      status={status}
      open={open}
      isNewest={open === newest}
      saving={saving}
      failed={open !== undefined && failedId === open.id}
      onJudge={judge}
      onNewest={() => show(undefined)}
    />
  );
  const storyList = (
    <Story
      events={storyOf({ ...story, retakes, replies }, (reply) => [bug, retakeOf(reply) ?? bug])}
      open={open?.id}
      onOpen={retakes.length > 1 ? show : undefined}
      onJump={jump}
      onDelete={remove}
    >
      <ReplyField
        player={player}
        retake={openNumber}
        signedIn={signedIn}
        name={name}
        canRename={canRename}
        onJump={jump}
        onSend={send}
      />
    </Story>
  );
  /** Not twice: in these states it is the one thing to do. */
  const isShared = open === newest && status !== "fix_in" && !(open && !open.verdict);

  return (
    <ReportPage
      title={report.title}
      status={status}
      filling={filling}
      tools={
        <div className="flex items-center gap-1 md:gap-2">
          {!isShared && <CopyLink report={report} />}
          {report.canManage && <MoreMenu report={report} />}
        </div>
      }
    >
      {!open ? (
        <BugVideo recording={bug} handle={player} replies={marked} next={next} story={storyList} />
      ) : (
        <>
          <SideBySide
            key={open.id}
            before={bug}
            after={open}
            fixed={open.verdict === "fixed"}
            filling={filling}
            onFilled={() => setFilling(false)}
            handle={player}
            replies={marked}
          />
          {next}
          <div className="mx-auto max-w-3xl">{storyList}</div>
        </>
      )}
      <footer className="mt-8">{children}</footer>
    </ReportPage>
  );
}
