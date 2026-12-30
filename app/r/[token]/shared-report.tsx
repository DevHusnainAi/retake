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
import type { Pin } from "@/lib/reply-rules";
import type { Story as SavedStory } from "@/lib/story";
import type { PlayerHandle } from "@/lib/use-player-handle";
import { DevNext } from "./dev-next";

export function SharedReportView({
  token,
  title,
  bug,
  retake,
  status: savedStatus,
  story,
  signedIn,
  name,
}: SharedReport & {
  token: string;
  story: SavedStory;
  signedIn: boolean;
  /** Under their replies, once it is known. */
  name?: string;
}) {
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
    if (reply.seconds !== null) scrollTo(0, 0);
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
    <DevNext
      status={status}
      newest={story.retakes.at(-1)}
      isExample={token === EXAMPLE}
      failed={failed}
      onFix={fix}
    />
  );
  const storyList = (
    <Story events={storyOf({ ...story, claims, replies }, () => [bug, retake ?? bug])} onJump={jump}>
      {token !== EXAMPLE && (
        <ReplyField
          player={player}
          retake={newest || null}
          signedIn={signedIn}
          name={name}
          canRename
          onJump={jump}
          onSend={send}
        />
      )}
    </Story>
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
          />
          {next}
          <div className="mx-auto max-w-3xl">{storyList}</div>
        </>
      ) : (
        <BugVideo recording={bug} handle={player} replies={replies} next={next} story={storyList} />
      )}
    </ReportPage>
  );
}
