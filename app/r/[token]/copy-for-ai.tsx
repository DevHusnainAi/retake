"use client";

import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { forAi, type BugForAi } from "@/lib/for-ai";
import { useCopy } from "@/lib/use-copy";

/** The video as text for a coding agent, until it is done. */
export function CopyForAi({ bug, token, className = light.quiet }: { bug: BugForAi; /** Null while the link is off. */ token: string | null; className?: string }) {
  const { state, copy } = useCopy();
  if (bug.status === "fixed") return null;
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => copy(forAi(bug, token && `${location.origin}/r/${token}`))}
      >
        {className !== light.quiet && <Icon name="ai" className="size-4.5" />}
        <span aria-live="polite">{state === "copied" ? "Copied" : "Copy for AI"}</span>
      </button>
      {state === "failed" && <p role="alert">Your browser did not let us copy. Try again.</p>}
    </>
  );
}
