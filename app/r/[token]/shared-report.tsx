"use client";

import { Header } from "@/app/header";
import { LocalTime } from "@/app/local-time";
import { StatusWord } from "@/app/marks";
import { BugVideo } from "@/app/report/[id]/bug-video";
import { SideBySide } from "@/app/report/[id]/side-by-side";
import type { SharedReport } from "@/lib/reports";
import { FixPanel } from "./fix-panel";

export function SharedReportView({ token, title, status, fixClaimedAt, bug, retake }: SharedReport & { token: string }) {
  const note = {
    open: retake
      ? "The bug was recorded again. The result is not in yet."
      : "Press the button when your fix is live. The same steps are then recorded again to check it.",
    fix_in: fixClaimedAt !== null && (
      <>
        Waiting for a new recording since <LocalTime ms={fixClaimedAt} dateOnly />
      </>
    ),
    fixed: "The same steps were recorded again and the bug is gone. There is nothing left to do.",
    still_broken: "Compare both videos to see what is left. Press the button when your next fix is live.",
  }[status];
  const panel = <FixPanel token={token} status={status} />;

  return (
    <>
      <Header title={title} note={note}>
        <StatusWord status={status} />
      </Header>
      <main className="px-4 pb-6 md:px-5">
        {retake ? (
          <SideBySide before={bug} after={retake} fixed={status === "fixed"}>
            {() => panel}
          </SideBySide>
        ) : (
          <BugVideo recording={bug} action={panel} />
        )}
      </main>
    </>
  );
}
