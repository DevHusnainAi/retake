"use client";

import { startTransition, useOptimistic, useState } from "react";
import { claimFix } from "@/app/actions";
import { BugVideo } from "@/app/report/[id]/bug-video";
import { ReportPage } from "@/app/report/[id]/report-page";
import { SideBySide } from "@/app/report/[id]/side-by-side";
import { Story, storyOf } from "@/app/report/[id]/story";
import type { SharedReport } from "@/lib/reports";
import { FixButton } from "./fix-button";

export function SharedReportView({
  token,
  title,
  bug,
  retake,
  createdAt,
  retakes,
  ...saved
}: SharedReport & { token: string }) {
  // "I fixed it" shows at once and is sent behind that. If sending fails, React goes back to `saved`.
  const [{ status, fixClaimedAt }, showClaim] = useOptimistic(
    saved,
    (_, fixClaimedAt: number): typeof saved => ({ status: "fix_in", fixClaimedAt }),
  );
  const [failed, setFailed] = useState(false);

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
          <SideBySide before={bug} after={retake} fixed={status === "fixed"}>
            {() => button}
          </SideBySide>
          {said}
        </>
      ) : (
        <BugVideo
          recording={bug}
          action={
            <>
              {button}
              {said}
            </>
          }
        />
      )}
      <Story events={storyOf({ createdAt, fixClaimedAt }, retakes)} />
    </ReportPage>
  );
}
