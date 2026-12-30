"use client";

import { startTransition, useOptimistic, useRef, useState } from "react";
import { claimFix } from "@/app/actions";
import { replyToLink } from "@/app/reply-actions";
import { BugVideo } from "@/app/report/[id]/bug-video";
import { ReplyField } from "@/app/report/[id]/reply-field";
import { ReportPage } from "@/app/report/[id]/report-page";
import { SideBySide } from "@/app/report/[id]/side-by-side";
import { Story, storyOf } from "@/app/report/[id]/story";
import { useReplies } from "@/app/report/[id]/use-replies";
import { EXAMPLE } from "@/lib/example";
import type { SharedReport } from "@/lib/reports";
import type { Reply, Story as SavedStory } from "@/lib/story";
import type { PlayerHandle } from "@/lib/use-player-handle";
import { FixButton } from "./fix-button";

export function SharedReportView({
  token,
  title,
  bug,
  retake,
  status: savedStatus,
  story,
}: SharedReport & { token: string; story: SavedStory }) {
  // "I fixed it" shows at once and is sent behind that. If sending fails, React goes back to what is saved.
  const [{ status, claims }, showClaim] = useOptimistic(
    { status: savedStatus, claims: story.claims },
    ({ claims }, now: number) => ({ status: "fix_in" as const, claims: [...claims, now] }),
  );
  const [failed, setFailed] = useState(false);
  const player = useRef<PlayerHandle>(null);
  const { replies, send } = useReplies(story.replies, {
    fromLink: true,
    send: (reply) => replyToLink(token, reply),
  });
  const newest = story.retakes.length;

  // Only the newest retake can be watched here, so replies to an older one show the same step in it.
  function jump(reply: Reply) {
    player.current?.show(reply);
    scrollTo(0, 0);
  }

  function fix() {
    setFailed(false);
    startTransition(async () => {
      showClaim(Date.now());
      try {
        await claimFix(token);
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    });
  }

  const note = {
    open: retake
      ? "The bug was recorded again. The result is not in yet."
      : "Press the button when your fix is live. The same steps are then recorded again to check it.",
    fix_in: (
      <>
        <strong className="text-ink">Thank you.</strong> The same steps are recorded again next, to check your fix.
        The result will be on this same link.
      </>
    ),
    fixed: "The same steps were recorded again and the bug is gone. There is nothing left to do.",
    still_broken: "Compare both videos to see what is left. Press the button when your next fix is live.",
  }[status];
  const said = (
    <p role="status" className="my-3 text-muted">
      {note}
    </p>
  );
  const button = <FixButton status={status} failed={failed} onFix={fix} />;

  return (
    <ReportPage title={title} status={status}>
      {retake ? (
        <>
          <SideBySide
            key={newest}
            before={bug}
            after={retake}
            fixed={status === "fixed"}
            handle={player}
            replies={replies}
          >
            {() => button}
          </SideBySide>
          {said}
        </>
      ) : (
        <BugVideo
          recording={bug}
          handle={player}
          replies={replies}
          action={
            <>
              {button}
              {said}
            </>
          }
        />
      )}
      <Story
        events={storyOf({ ...story, claims, replies }, () => [bug, retake ?? bug])}
        onJump={jump}
      >
        {token !== EXAMPLE && <ReplyField player={player} retake={newest || null} onSend={send} />}
      </Story>
    </ReportPage>
  );
}
