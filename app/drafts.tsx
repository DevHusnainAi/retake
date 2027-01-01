"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteDraft, listDrafts } from "@/lib/local";
import { draftLock } from "@/lib/recorder";
import { formatTime } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import css from "./drafts.module.css";
import { Icon } from "./icons";
import light from "./light/light.module.css";
import { LocalTime } from "./local-time";

/** What the last page found, so the next one shows it at once. Never set on the server. */
let known: Draft[] | undefined;

/** Recordings that were never saved, without the ones another tab is recording right now. */
async function loadDrafts(): Promise<Draft[]> {
  try {
    const locks = await navigator.locks?.query();
    const live = new Set(locks?.held?.map((lock) => lock.name));
    known = (await listDrafts()).filter((draft) => !live.has(draftLock(draft.id)));
  } catch (error) {
    // Private windows can block this storage. The saved bugs still show.
    console.error(error);
    known = [];
  }
  return known;
}

/** The recordings on this device that are not saved. Undefined until they are read. */
export function useDrafts() {
  const [drafts, setDrafts] = useState(known);
  useEffect(() => {
    const stop = new AbortController();
    void loadDrafts().then(setDrafts);
    // Another tab may still record, or this one stores the last second of what it did. Look again when that is over.
    void navigator.locks?.query().then(({ held = [] }) => {
      for (const { name = "" } of held) {
        if (!name.startsWith(draftLock(""))) continue;
        navigator.locks.request(name, { signal: stop.signal }, () => {}).then(loadDrafts).then(setDrafts, () => {});
      }
    });
    return () => stop.abort();
  }, []);

  return { drafts, remove: (id: string) => deleteDraft(id).then(loadDrafts).then(setDrafts) };
}

export const DraftList = ({ drafts, onDelete }: { drafts: Draft[]; onDelete(id: string): Promise<void> }) => (
  <ul className={css.drafts}>
    {drafts.map((draft) => (
      <DraftRow key={draft.id} draft={draft} onDelete={() => onDelete(draft.id)} />
    ))}
  </ul>
);

export const draftTitle = ({ kind, title }: Pick<Draft, "kind" | "title">) =>
  kind === "retake" ? `${title}, recorded again` : title || "Unfinished recording";

function DraftRow({ draft, onDelete }: { draft: Draft; onDelete(): Promise<void> }) {
  const [state, setState] = useState<"idle" | "asking" | "deleting" | "failed">("idle");
  const asking = state === "asking" || state === "deleting";

  function remove() {
    setState("deleting");
    onDelete().catch((error) => {
      console.error(error);
      setState("failed");
    });
  }

  return (
    <li className={css.draft}>
      <span className={css.picture} aria-hidden="true">
        <Icon name={asking ? "delete" : "recorded"} className="size-5" />
      </span>
      <div className={css.words}>
        <p dir="auto">{asking ? "Delete this recording for good?" : draftTitle(draft)}</p>
        <p role={state === "failed" ? "alert" : undefined}>
          {state === "failed" ? (
            "This recording was not deleted. Try again."
          ) : (
            <>
              {formatTime(draft.duration)} · <LocalTime ms={draft.createdAt} /> · Only on this device
            </>
          )}
        </p>
      </div>
      <div className={css.actions}>
        {asking ? (
          <>
            {/* First, so that a double click on Delete does not delete. */}
            <button type="button" className={light.quiet} disabled={state === "deleting"} onClick={() => setState("idle")}>
              Keep it
            </button>
            <button type="button" className={`${light.quiet} ${css.red}`} disabled={state === "deleting"} onClick={remove}>
              {state === "deleting" ? "Deleting…" : "Yes, delete"}
            </button>
          </>
        ) : (
          <>
            <button type="button" className={light.quiet} onClick={() => setState("asking")}>
              Delete
            </button>
            <Link href={`/edit/${draft.id}`} className={light.solid}>
              Continue
            </Link>
          </>
        )}
      </div>
    </li>
  );
}
