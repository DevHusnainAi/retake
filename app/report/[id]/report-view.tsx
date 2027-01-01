"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setVerdict } from "@/app/actions";
import { CopyLink } from "@/app/r/[token]/copy-link";
import { Room, Watch, type Team } from "@/app/r/[token]/watch";
import { deleteReply, replyToReport } from "@/app/reply-actions";
import { showsStatus, statusOf } from "@/lib/report-rules";
import type { FullReport } from "@/lib/reports";
import type { Story } from "@/lib/story";
import type { Recording } from "@/lib/types";
import { History } from "./history";
import { MoreMenu } from "./more-menu";
import { OwnerNext, type Verdict, type Waits } from "./owner-next";
import { OwnerRow } from "./owner-row";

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

/** The page of a video for whoever made it, and for their workspace. */
export function ReportView({
  story,
  signedIn,
  name,
  above,
  children,
  ...saved
}: FullReport & {
  story: Story;
  signedIn: boolean;
  /** Under their comments, once it is known. */
  name?: string;
  /** Above the page. */
  above: React.ReactNode;
  /** At the end of the top bar. */
  children: React.ReactNode;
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

  const waits: Waits | null =
    open && !open.verdict ? "result"
    : open !== newest ? "newest"
    : status === "fix_in" ? "retake"
    : !report.linkOn ? "link"
    : null;

  function judge(verdict: Verdict) {
    const { id } = open!;
    setFailedId(undefined);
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
    signIn: !signedIn,
  };

  return (
    <Watch
      title={report.title}
      status={hasStatus ? status : undefined}
      fills={fills}
      createdAt={report.createdAt}
      sender={sender}
      above={above}
      actions={
        <>
          {report.linkOn && <CopyLink token={report.shareToken} look={waits ? "quiet" : "solid"} />}
          {report.canManage && <MoreMenu report={report} />}
          {children}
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
        {waits && (
          <OwnerNext
            waits={waits}
            report={report}
            open={open}
            saving={saving}
            failed={failed}
            onJudge={judge}
            onNewest={() => setOpenId(undefined)}
          />
        )}
      </Room>
      <OwnerRow
        report={report}
        forAi={hasStatus && { title: report.title, status, steps: bug.steps, retakes, replies: story.replies }}
        open={open}
        waits={waits}
        saving={saving}
        failed={failed}
        onJudge={judge}
      >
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
      </OwnerRow>
    </Watch>
  );
}
