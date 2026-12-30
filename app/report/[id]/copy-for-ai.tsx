"use client";

import { forAi, type BugForAi } from "@/lib/for-ai";
import { useCopy } from "@/lib/use-copy";

/** In the heading row of the steps, until the bug is fixed. */
export function CopyForAi({ bug, token }: { bug: BugForAi; /** Null while the link is off. */ token: string | null }) {
  const { state, copy } = useCopy();
  if (bug.status === "fixed") return null;
  return (
    <>
      <button
        type="button"
        onClick={() => copy(forAi(bug, token && `${location.origin}/r/${token}`))}
        className="-my-2 ml-auto flex min-h-tap cursor-pointer items-center rounded-xl"
      >
        <span aria-live="polite" className="chip tap font-sans">
          {state === "copied" ? "Copied" : "Copy for AI"}
        </span>
      </button>
      {state === "failed" && (
        <p role="alert" className="basis-full pb-1 text-sm">
          Your browser did not let us copy. Try again.
        </p>
      )}
    </>
  );
}
