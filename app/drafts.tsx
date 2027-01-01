"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { deleteDraft, listDrafts } from "@/lib/local";
import { draftLock } from "@/lib/recorder";
import { formatTime } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { Dialog } from "./dialog";
import css from "./drafts.module.css";
import { Icon } from "./icons";
import light from "./light/light.module.css";
import { LocalTime } from "./local-time";
import { say } from "./message";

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

export function DraftList({ drafts, onDelete }: { drafts: Draft[]; onDelete(id: string): Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  /** The one that the dialog asks about. */
  const [going, setGoing] = useState<Draft>();

  async function remove() {
    try {
      await onDelete(going!.id);
      say("Recording deleted");
    } catch (error) {
      console.error(error);
      return { error: "This recording was not deleted. Try again." };
    }
  }

  return (
    <>
      <ul className={css.drafts}>
        {drafts.map((draft) => (
          <DraftRow
            key={draft.id}
            draft={draft}
            onDelete={() => {
              setGoing(draft);
              dialog.current?.showModal();
            }}
          />
        ))}
      </ul>
      <Dialog
        ref={dialog}
        title="Delete this recording?"
        text={`“${going && draftTitle(going)}” is only on this device, so it goes for good.`}
        yes="Delete recording"
        busyText="Deleting…"
        onYes={remove}
      />
    </>
  );
}

export const draftTitle = ({ kind, title }: Pick<Draft, "kind" | "title">) =>
  kind === "retake" ? `${title}, recorded again` : title || "Unfinished recording";

const DraftRow = ({ draft, onDelete }: { draft: Draft; onDelete(): void }) => (
  <li className={css.draft}>
    <span className={css.picture} aria-hidden="true">
      <Icon name="recorded" className="size-5" />
    </span>
    <div className={css.words}>
      <p dir="auto">{draftTitle(draft)}</p>
      <p>
        {formatTime(draft.duration)} · <LocalTime ms={draft.createdAt} /> · Only on this device
      </p>
    </div>
    <div className={css.actions}>
      <button type="button" className={light.quiet} onClick={onDelete}>
        Delete
      </button>
      <Link href={`/edit/${draft.id}`} className={light.solid}>
        Continue
      </Link>
    </div>
  </li>
);
