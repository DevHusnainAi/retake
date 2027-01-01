"use client";

import { useRef, useSyncExternalStore } from "react";
import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { resetInvite } from "@/app/workspace-actions";
import { useCopy } from "@/lib/use-copy";
import { Ask } from "./ask";
import styles from "./workspace.module.css";

/** The one main thing of the page. `token` is missing while the page is on its way. */
export function Invite({ token }: { token: string | null }) {
  const field = useRef<HTMLInputElement>(null);
  const { state, copy } = useCopy();
  const site = useSyncExternalStore(() => () => {}, () => location.origin, () => "");
  const link = site && token ? `${site}/join/${token}` : "";

  async function copyLink() {
    if (!(await copy(link))) field.current?.select();
  }

  return (
    <div className={styles.link}>
      <input ref={field} readOnly aria-label="Invite link" value={link} onFocus={(event) => event.target.select()} />
      <button type="button" className={light.solid} data-copied={state === "copied" || undefined} onClick={copyLink}>
        <Icon name={state === "copied" ? "check" : "link"} className="size-5" />
        <span aria-live="polite">{state === "copied" ? "Link copied" : "Copy invite link"}</span>
      </button>
      {state === "failed" && <p role="alert">Your browser did not let us copy. Copy the link from the field.</p>}
      <Ask
        label="Reset link"
        title="Make a new invite link?"
        text="The old one stops working at once. Everyone who joined stays."
        yes="Make a new link"
        busyText="Making it…"
        icon="link"
        onYes={resetInvite}
      />
    </div>
  );
}
