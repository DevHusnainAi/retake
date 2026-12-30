"use client";

import { Icon } from "@/app/icons";
import type { Report } from "@/lib/types";
import { useCopy } from "@/lib/use-copy";

/** Big where it is the one thing to do. In the top bar only its icon shows on a phone. */
export function CopyLink({ report, primary = false }: { report: Report; primary?: boolean }) {
  const { state, copy } = useCopy();
  const path = `/r/${report.shareToken}`;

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
      className={`btn ${primary ? "btn-primary btn-big md:min-w-40" : "btn-secondary max-md:bg-transparent max-md:px-2.5 max-md:border-transparent md:min-w-30"}`}
      onClick={() => copy(location.origin + path)}
    >
      {!primary && (
        <Icon name={state === "copied" ? "check" : "link"} className="size-5 md:size-4" />
      )}
      <span aria-live="polite" className={primary ? "" : "max-md:sr-only"}>
        {state === "copied" ? "Link copied" : "Copy link"}
      </span>
    </button>
  );
}
