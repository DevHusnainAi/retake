"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/app/icons";

const LOOK = {
  /** On a phone only its icon shows. */
  bar: "btn-secondary max-md:bg-transparent max-md:px-2.5 md:min-w-30",
  /** The one thing to do. */
  primary: "btn-primary btn-big md:min-w-40",
  /** Beside the one thing to do. As wide with "Copied" in it. */
  second: "btn-secondary btn-big min-w-27",
};

/** Copies the share link with this token. Only for a link that is on. */
export function CopyLink({ token, look = "bar" }: { token: string; look?: keyof typeof LOOK }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const path = `/r/${token}`;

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

  // The browser can refuse to copy. Then the link itself is there to copy by hand.
  if (state === "failed") {
    return (
      <input
        readOnly
        aria-label="Link to share"
        value={location.origin + path}
        ref={(input) => input?.select()}
        className={`field ${look === "primary" ? "w-72 max-md:w-full" : "w-40 md:w-64"}`}
      />
    );
  }
  return (
    <button
      type="button"
      className={`btn ${LOOK[look]}`}
      onClick={copy}
    >
      {look === "bar" && (
        <Icon name={state === "copied" ? "check" : "link"} className="size-5 md:size-4" />
      )}
      <span aria-live="polite" className={look === "bar" ? "max-md:sr-only" : ""}>
        {state !== "copied" ? "Copy link" : look === "second" ? "Copied" : "Link copied"}
      </span>
    </button>
  );
}
