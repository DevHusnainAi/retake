"use client";

import { useEffect, useState } from "react";
import type { Report } from "@/lib/types";

/** Big where it is the one thing to do. In the top bar only its icon shows on a phone. */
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
        className={`field ${primary ? "w-72 max-md:w-full" : "w-40 md:w-64"}`}
      />
    );
  }
  return (
    <button
      type="button"
      className={`btn ${primary ? "btn-primary btn-big md:min-w-40" : "btn-secondary max-md:bg-transparent max-md:px-2.5 md:min-w-38"}`}
      onClick={copy}
    >
      {!primary && (
        <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-2 md:size-5" aria-hidden="true">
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
