"use client";

import { useState } from "react";
import { DraftList, draftTitle, useDrafts } from "@/app/drafts";
import { hasWords, headline, lookThrough, type Bug } from "@/lib/library-rules";
import { BigCard, ExampleCard } from "./big-card";
import { BugCard } from "./bug-card";
import { Empty } from "./empty";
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
          : headline({ view, searching, shown: amount, needs: counts["needs-you"], total: bugs.length })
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
        <ExampleCard />
      ) : amount === 0 ? (
        <Empty view={view} searching={searching} isNew={bugs.length === 0} />
      ) : view === "drafts" ? (
        shownDrafts && (
          <div className={styles.drafts}>
            <p>Not saved yet, so nobody else can see these.</p>
            <DraftList drafts={shownDrafts} onDelete={remove} />
          </div>
        )
      ) : (
        // They come with what needs you first, and then the newest.
        <Bugs bugs={shown} big={!searching && (view === "all" || view === "needs-you" || shown.length === 1)} />
      )}
    </Frame>
  );
}

/** The cards come in one after the other, but nobody waits for the last one. */
const MOST_WAITING = 9;

function Bugs({ bugs, big }: { bugs: Bug[]; big: boolean }) {
  const rest = big ? bugs.slice(1) : bugs;
  return (
    <>
      {big && <BigCard key={bugs[0].id} bug={bugs[0]} />}
      {rest.length > 0 && (
        <section className={styles.rest}>
          {big && <h2>Everything else</h2>}
          <ul className={styles.grid}>
            {rest.map((bug, i) => (
              <li key={bug.id} className={styles.in} style={{ "--i": Math.min(i, MOST_WAITING) } as React.CSSProperties}>
                <BugCard bug={bug} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
