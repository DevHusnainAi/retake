"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useRef, useState } from "react";
import { claimFix } from "@/app/actions";
import { replyToLink } from "@/app/reply-actions";
import { BugVideo } from "@/app/report/[id]/bug-video";
import { Below, NextPanel } from "@/app/report/[id]/next-panel";
import { ReplyField } from "@/app/report/[id]/reply-field";
import { ReportPage } from "@/app/report/[id]/report-page";
import { SideBySide } from "@/app/report/[id]/side-by-side";
import { Story, storyOf } from "@/app/report/[id]/story";
import { useReplies } from "@/app/report/[id]/use-replies";
import { CAPTION, EXAMPLE } from "@/lib/example";
import type { SharedReport } from "@/lib/reports";
import type { Pin } from "@/lib/reply-rules";
import type { Story as SavedStory } from "@/lib/story";
import type { PlayerHandle } from "@/lib/use-player-handle";
import { Fix } from "./fix";

export function SharedReportView({
  token,
  title,
  bug,
  retake,
  status: savedStatus,
  story,
  signedIn,
}: SharedReport & { token: string; story: SavedStory; signedIn: boolean }) {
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
  function jump(reply: Pin) {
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

  const next = (
    <NextPanel>
      {token === EXAMPLE ? (
        <div className="flex flex-col gap-3">
          <p className="text-muted">{CAPTION} Now show one of yours.</p>
          <Link href="/record" className="btn btn-primary w-full">
            Record a bug
          </Link>
        </div>
      ) : (
        <>
          {status !== "fixed" && <Fix status={status} again={!!retake} failed={failed} onFix={fix} />}
          <ReplyField player={player} retake={newest || null} signedIn={signedIn} onJump={jump} onSend={send} />
        </>
      )}
    </NextPanel>
  );
  const storyList = (
    <Story events={storyOf({ ...story, claims, replies }, () => [bug, retake ?? bug])} onJump={jump} />
  );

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
            {() => status === "fixed" && <p className="text-muted">The bug is gone.</p>}
          </SideBySide>
          <Below next={next} story={storyList} />
        </>
      ) : (
        <BugVideo recording={bug} handle={player} replies={replies} next={next} story={storyList} />
      )}
    </ReportPage>
  );
}
