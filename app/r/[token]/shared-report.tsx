"use client";

import { startTransition, useOptimistic, useRef, useState } from "react";
import { claimFix } from "@/app/actions";
import { AccountButton } from "@/app/account-button";
import { replyToLink } from "@/app/reply-actions";
import { Activity, eventsOf } from "@/app/report/[id]/activity";
import { BugVideo } from "@/app/report/[id]/bug-video";
import { CopyForAi } from "@/app/report/[id]/copy-for-ai";
import { ReplyBox } from "@/app/report/[id]/reply-box";
import { ReportPage } from "@/app/report/[id]/report-page";
import { SideBySide } from "@/app/report/[id]/side-by-side";
import { useReplies } from "@/app/report/[id]/use-replies";
import { EXAMPLE } from "@/lib/example";
import type { SharedReport } from "@/lib/reports";
import type { Pin } from "@/lib/reply-rules";
import type { Story } from "@/lib/story";
import type { User } from "@/lib/supabase/server";
import type { PlayerHandle } from "@/lib/use-player-handle";
import { DevNext } from "./dev-next";

export function SharedReportView({
  token,
  title,
  bug,
  retake,
  status: savedStatus,
  story,
  user,
  name,
}: SharedReport & {
  token: string;
  story: Story;
  /** Null for someone who only has the link. */
  user: User | null;
  /** Under their replies, once it is known. */
  name?: string;
}) {
  // "I fixed it" shows at once and is sent behind that. If sending fails, React goes back to what is saved.
  const [{ status, claims }, showClaim] = useOptimistic(
    { status: savedStatus, claims: story.claims },
    ({ claims }, now: number) => ({ status: "fix_in" as const, claims: [...claims, { at: now, agent: null }] }),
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
  const activity = (
    <Activity events={eventsOf({ ...story, claims, replies }, () => [bug, retake ?? bug])} onJump={jump}>
      {token !== EXAMPLE && (
        <ReplyBox
          player={player}
          retake={newest || null}
          signedIn={!!user?.email}
          name={name}
          canRename
          onJump={jump}
          onSend={send}
        />
      )}
    </Activity>
  );
  const copy = (
    <CopyForAi bug={{ title, status, steps: bug.steps, retakes: story.retakes, replies }} token={token} />
  );

  return (
    <ReportPage title={title} status={status} tools={<AccountButton user={user} name={name} />}>
      {retake ? (
        <SideBySide
            key={newest}
            before={bug}
            after={retake}
            fixed={status === "fixed"}
            handle={player}
            replies={replies}
            next={next}
            activity={activity}
            copy={copy}
          />
      ) : (
        <BugVideo recording={bug} handle={player} replies={replies} next={next} activity={activity} copy={copy} />
      )}
    </ReportPage>
  );
}
