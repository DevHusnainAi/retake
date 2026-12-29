"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { deleteReport, setLink } from "@/app/actions";
import type { Report } from "@/lib/types";

export function CopyLink({ report, primary }: { report: Report; primary: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const path = `/r/${report.shareToken}`;

  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.origin + path);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  if (!report.linkOn) return null;
  // The browser can refuse to copy. Then the link itself is there to copy by hand.
  if (state === "failed") {
    return (
      <input
        readOnly
        aria-label="Link to share"
        value={location.origin + path}
        ref={(input) => input?.select()}
        className="h-11 w-full max-w-md rounded-lg border border-line bg-panel px-3"
      />
    );
  }
  return (
    <button
      type="button"
      className={`btn min-w-32 ${primary ? "btn-primary" : "btn-secondary"}`}
      onClick={copy}
    >
      <span aria-live="polite">{state === "copied" ? "Link copied" : "Copy link"}</span>
    </button>
  );
}

/** The quiet part at the bottom: turn the link off or on, and delete. */
export function Manage({ report }: { report: Report }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, startTransition] = useTransition();

  const run = (work: () => Promise<void>) =>
    startTransition(async () => {
      setFailed(false);
      try {
        await work();
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    });

  return (
    <section
      aria-label="Link and report"
      className="mt-12 border-t border-line pt-5 text-sm text-muted"
    >
      {asking ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="mr-2 text-base font-medium text-ink">
            Delete this report, its videos and its link for good?
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await deleteReport(report.id);
                router.replace("/");
              })
            }
          >
            {busy ? "Deleting…" : "Yes, delete"}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => setAsking(false)}
          >
            Keep it
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-6">
          <p>
            {report.linkOn
              ? "Anyone with the link can watch this report."
              : "The link is off, so nobody new can open it."}
          </p>
          <button
            type="button"
            className="link"
            disabled={busy}
            onClick={() => run(() => setLink(report.id, !report.linkOn))}
          >
            {report.linkOn ? "Turn link off" : "Turn link on"}
          </button>
          <button type="button" className="link" disabled={busy} onClick={() => setAsking(true)}>
            Delete report
          </button>
        </div>
      )}
      {failed && (
        <p role="alert" className="mt-2 font-medium text-ink">
          That did not work. Check your connection and try again.
        </p>
      )}
    </section>
  );
}
