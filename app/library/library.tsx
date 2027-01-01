"use client";

import { useState } from "react";
import { DraftList, draftTitle, useDrafts } from "@/app/drafts";
import { hasWords, headline, lookThrough, type Bug } from "@/lib/library-rules";
import { BugCard } from "./bug-card";
import { Empty, First } from "./empty";
import { Frame, type Place } from "./frame";
import styles from "./library.module.css";
import { useView } from "./use-filter";

export function Library({
  bugs,
  email,
  name,
  workspace,
  inWorkspace,
}: {
  bugs: Bug[];
  /** Missing for a guest. */
  email?: string;
  name?: string;
  workspace: Place | null;
  /** Whether these are the workspace's bugs, or "Mine". */
  inWorkspace: boolean;
}) {
  const workspaceId = inWorkspace && workspace ? workspace.id : null;
  const { drafts, remove } = useDrafts();
  const asked = useView(workspaceId);
  // Also after the last draft was saved or deleted.
  const view = asked === "drafts" && drafts?.length === 0 ? "all" : asked;
  const [search, setSearch] = useState("");
  const searching = search.trim() !== "";
  const { counts, shown } = lookThrough(bugs, view === "drafts" ? "all" : view, search);
  const shownDrafts = drafts?.filter((draft) => hasWords(draftTitle(draft), search));
  /** Missing until the drafts are read. */
  const amount = view === "drafts" ? shownDrafts?.length : shown.length;

  return (
    <Frame
      view={view}
      title={
        amount === undefined
          ? undefined
          : headline({ view, searching, shown: amount, total: bugs.length })
      }
      counts={counts}
      drafts={drafts?.length ?? 0}
      workspace={workspace}
      workspaceId={workspaceId}
      email={email}
      name={name}
      search={search}
      onSearch={setSearch}
    >
      {view === "all" && bugs.length === 0 && !searching ? (
        <First workspaceId={workspaceId} />
      ) : amount === 0 ? (
        <Empty view={view} searching={searching} />
      ) : view === "drafts" ? (
        shownDrafts && (
          <div className={styles.drafts}>
            <p>Not saved yet, so nobody else can see these.</p>
            <DraftList drafts={shownDrafts} onDelete={remove} />
          </div>
        )
      ) : (
        <ul className={styles.grid}>
          {shown.map((bug, i) => (
            <li key={bug.id} className={styles.in} style={{ "--i": Math.min(i, MOST_WAITING) } as React.CSSProperties}>
              <BugCard bug={bug} />
            </li>
          ))}
        </ul>
      )}
    </Frame>
  );
}

/** The cards come in one after the other, but nobody waits for the last one. */
const MOST_WAITING = 9;
