"use client";

import { useState, useTransition } from "react";
import { claimFix } from "@/app/actions";
import { LocalTime } from "@/app/local-time";
import { StatusLine } from "@/app/marks";
import type { Status } from "@/lib/report-rules";

/** The status in words, what happens next, and the developer's one button. */
export function FixPanel({
  token,
  status,
  fixClaimedAt,
  hasRetake,
}: {
  token: string;
  status: Status;
  fixClaimedAt: number | null;
  hasRetake: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [busy, startTransition] = useTransition();

  const next = {
    open: hasRetake
      ? "The bug was recorded again. The result is not in yet."
      : "Press the button when your fix is live. The same steps are then recorded again to check it.",
    fix_in:
      "Thank you. Next, the same steps are recorded again to check your fix. The new video and the result will be on this same link.",
    fixed: "The same steps were recorded again and the bug is gone. There is nothing left to do.",
    still_broken:
      "Compare both videos to see what is left. Press the button when your next fix is live.",
  }[status];

  return (
    <section aria-label="Status" className="w-full">
      <div role="status">
        <StatusLine status={status}>
          {fixClaimedAt !== null && (
            <span className="font-normal text-muted">
              {" "}
              since <LocalTime ms={fixClaimedAt} />
            </span>
          )}
        </StatusLine>
        <p className="mt-1 max-w-prose text-muted">{next}</p>
      </div>
      {(status === "open" || status === "still_broken") && (
        <button
          type="button"
          className="btn btn-primary mt-4 min-h-13 w-full px-8 text-lg sm:w-auto"
          disabled={busy}
          onClick={() =>
            startTransition(async () => {
              setFailed(false);
              try {
                await claimFix(token);
              } catch (error) {
                console.error(error);
                setFailed(true);
              }
            })
          }
        >
          {busy ? "Sending…" : "I fixed it"}
        </button>
      )}
      {failed && (
        <p role="alert" className="mt-3 font-medium">
          That was not sent. Check your connection and try again.
        </p>
      )}
    </section>
  );
}
