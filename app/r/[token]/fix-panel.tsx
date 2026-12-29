"use client";

import { useState, useTransition } from "react";
import { claimFix } from "@/app/actions";
import type { Status } from "@/lib/report-rules";

/** The developer's one button. After it is pressed, what happens next. */
export function FixPanel({ token, status }: { token: string; status: Status }) {
  const [failed, setFailed] = useState(false);
  const [busy, startTransition] = useTransition();

  return (
    <section aria-label="Your fix" className="max-w-md">
      <p role="status" className="text-pretty">
        {status === "fix_in" && (
          <>
            <strong>Thank you.</strong> The same steps are recorded again next, to check your fix.
            The result will be on this same link.
          </>
        )}
      </p>
      {(status === "open" || status === "still_broken") && (
        <button
          type="button"
          className="btn btn-accent btn-big w-full md:min-w-72"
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
        <p role="alert" className="mt-3 font-bold">
          That was not sent. Check your connection and try again.
        </p>
      )}
    </section>
  );
}
