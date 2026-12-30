"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/app/icons";
import { resetInvite } from "@/app/workspace-actions";
import { Ask } from "./ask";

export function Invite({ token }: { token: string }) {
  const field = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const site = useSyncExternalStore(() => () => {}, () => location.origin, () => "");
  const link = `${site}/join/${token}`;

  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setState("copied");
    } catch {
      setState("failed");
      field.current?.select();
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={field}
        readOnly
        aria-label="Invite link"
        value={link}
        onFocus={(event) => event.target.select()}
        className="field mono w-full"
      />
      {state === "failed" && (
        <p role="alert" className="text-pretty">
          Your browser did not let us copy. Copy the link from the field.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary min-w-44" onClick={copy}>
          <Icon name={state === "copied" ? "check" : "link"} className="size-4.5" />
          <span aria-live="polite">{state === "copied" ? "Link copied" : "Copy invite link"}</span>
        </button>
        <Ask
          label="Reset link"
          question="Make a new invite link?"
          text="The old one stops working at once. Everyone who joined stays."
          yes="Yes, reset it"
          action={resetInvite}
        />
      </div>
    </div>
  );
}
