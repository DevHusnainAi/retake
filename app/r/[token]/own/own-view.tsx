"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { setVerdict } from "@/app/actions";
import { Icon } from "@/app/icons";
import { CopyLink } from "@/app/r/[token]/copy-link";
import { useWatched } from "@/app/r/[token]/use-watched";
import { Room, Watch, type Team } from "@/app/r/[token]/watch";
import css from "@/app/r/[token]/watch.module.css";
import { deleteReply, replyToReport } from "@/app/reply-actions";
import { showsStatus, statusOf } from "@/lib/report-rules";
import type { FullReport } from "@/lib/reports";
import type { Story } from "@/lib/story";
import type { Recording } from "@/lib/types";
import { ArrivalNote, useArrival } from "./arrival";
import { History } from "./history";
import { MoreMenu } from "./more-menu";
import { NextStep, type Step, type Verdict } from "./next-step";
import { Title } from "./title";
import { useSeen } from "./use-seen";

type Judged = { id: string; verdict: Verdict; verdictAt: number };

/** The report as it will be once this result is saved. */
function withResult(full: FullReport, { id, ...result }: Judged): FullReport {
  const { report, retakes } = full;
  return {
    ...full,
    report: id === retakes.at(-1)?.id ? { ...report, fixClaimedAt: null } : report,
    retakes: retakes.map((r) => (r.id === id ? { ...r, ...result } : r)),
  };
}

/** The page of a video for whoever made it, and for their workspace: what a visitor sees, and what only they can do. */
export function OwnView({
  story,
  name,
  watched,
  above,
  ...saved
}: FullReport & {
  story: Story;
  /** Under their comments, once it is known. */
  name?: string;
  /** How many people watched it. Missing for someone else in the workspace. */
  watched?: number;
  /** Above the page. */
  above: React.ReactNode;
}) {
  // A result shows at once and is saved behind that. If saving fails, React goes back to `saved`.
  const [{ report, bug, retakes, sender }, showResult] = useOptimistic(saved, withResult);
  const [saving, startSaving] = useTransition();
  /** The retake whose result was not saved. */
  const [failedId, setFailedId] = useState<string>();
  const [openId, setOpenId] = useState<string>();
  /** "Done" was just pressed. */
  const [fills, setFills] = useState(false);

  const newest = retakes.at(-1);
  const open = retakes.find((r) => r.id === openId) ?? newest;
  const status = statusOf(report.fixClaimedAt, newest);
  const hasStatus = showsStatus(status, bug.steps.length, newest !== undefined);
  const failed = open !== undefined && failedId === open.id;

  const step: Step =
    !report.linkOn ? "linkOff"
    : open !== newest ? "earlier"
    : open && !open.verdict ? "result"
    : status === "fix_in" ? "changed"
    : status === "still_broken" ? "notYet"
    : status === "fixed" ? "done"
    : "first";
  const path = `/r/${report.shareToken}`;
  const [arrival, setArrival] = useArrival(path);
  useSeen(report.id);
  const countMe = useWatched(report.shareToken);
  // The page has one main button. Until someone said something, and when it is done, that is the link.
  const linkIsMain = step === "done" || (step === "first" && story.replies.length === 0);

  function judge(verdict: Verdict) {
    const { id } = open!;
    setFailedId(undefined);
    setArrival(null); // the status is there again, and it just changed
    setFills(verdict === "fixed");
    startSaving(async () => {
      showResult({ id, verdict, verdictAt: Date.now() });
      try {
        await setVerdict(report.id, id, verdict);
      } catch (error) {
        console.error(error);
        setFailedId(id);
      }
    });
  }

  const inRoom = (video: Recording | undefined) => video && { video, number: retakes.indexOf(video) + 1 };
  const team: Team = {
    // One from before the first retake fits beside each of them.
    retakeOf: ({ retake }) => (retake === null ? undefined : inRoom(retakes[retake - 1])),
    show({ number }) {
      setOpenId(retakes[number - 1].id);
      scrollTo(0, 0);
    },
    remove: (id) => deleteReply(report.id, id),
  };

  return (
    <Watch
      title={report.title}
      heading={report.canManage && <Title reportId={report.id} title={report.title} />}
      status={hasStatus ? status : undefined}
      fills={fills}
      createdAt={report.createdAt}
      sender={sender}
      watched={watched}
      onPlay={report.canManage ? undefined : countMe}
      above={above}
      note={arrival && <ArrivalNote arrival={arrival} path={path} onCopied={() => setArrival("copied")} />}
      actions={
        <>
          <Link href="/" className={css.yours}>
            <Icon name="videos" className="size-5" />
            <span>Your videos</span>
          </Link>
          {report.linkOn && arrival !== "failed" && (
            <CopyLink token={report.shareToken} look={linkIsMain ? "solid" : "quiet"} />
          )}
          <MoreMenu
            report={report}
            onNotYet={(step === "result" || step === "done") && !saving ? () => judge("still_broken") : undefined}
            forAi={hasStatus && { title: report.title, status, steps: bug.steps, retakes, replies: story.replies }}
          />
        </>
      }
    >
      <Room
        video={bug}
        retake={inRoom(open)}
        saved={story.replies}
        name={name}
        send={(comment) => replyToReport(report.id, comment)}
        team={team}
      >
        <NextStep
          step={step}
          report={report}
          isMain={!linkIsMain && arrival !== "failed"}
          saving={saving}
          failed={failed}
          onJudge={judge}
          onNewest={() => setOpenId(undefined)}
        />
      </Room>
      {(retakes.length > 1 || story.claims.length > 0) && (
        <History
          createdAt={story.createdAt}
          claims={story.claims}
          retakes={retakes}
          open={open}
          onOpen={(id) => {
            setOpenId(id);
            scrollTo(0, 0);
          }}
        />
      )}
    </Watch>
  );
}
