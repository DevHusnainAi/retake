"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { deleteReport, setLink } from "@/app/actions";
import type { Report } from "@/lib/types";

/** Big where it is the one thing to do. In the header it shrinks to an icon on a phone. */
export function CopyLink({ report, primary = false }: { report: Report; primary?: boolean }) {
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
        className={`field ${primary ? "w-full" : "w-40 md:w-64"}`}
      />
    );
  }
  return (
    <button
      type="button"
      className={`btn ${primary ? "btn-primary btn-big max-lg:grow lg:w-full" : "btn-secondary max-md:-mr-2 max-md:border-transparent max-md:px-2 md:min-w-34"}`}
      onClick={copy}
    >
      {!primary && (
        <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-2 md:hidden" aria-hidden="true">
          {state === "copied" ? (
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path
              d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      )}
      <span aria-live="polite" className={primary ? "" : "max-md:sr-only"}>
        {state === "copied" ? "Link copied" : "Copy link"}
      </span>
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
    <section aria-label="Link and report">
      {asking ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="mr-2 text-base font-bold text-ink">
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
        <p role="alert" className="mt-2 font-bold text-ink">
          That did not work. Check your connection and try again.
        </p>
      )}
    </section>
  );
}
