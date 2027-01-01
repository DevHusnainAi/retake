"use client";

import { useState } from "react";
import { AccountButton } from "@/app/account-button";
import { DraftList, draftTitle, useDrafts } from "@/app/drafts";
import { Panel, Shell } from "@/app/light/shell";
import { hasWords, headline, lookThrough, type Bug } from "@/lib/library-rules";
import { BugCard } from "./bug-card";
import { Another, Empty, First } from "./empty";
import { Head } from "./head";
import { KeepThem } from "./keep-them";
import styles from "./library.module.css";
import { SpaceMenu, type Place } from "./space-menu";
import { Tabs } from "./tabs";
import { useView } from "./use-filter";

export function Library({
  bugs,
  email,
  name,
  photo,
  workspace,
  inWorkspace,
}: {
  bugs: Bug[];
  /** Missing for a guest. */
  email?: string;
  /** The one they chose, if they did. */
  name?: string;
  photo?: string | null;
  workspace: Place | null;
  /** Whether these are the workspace's videos, or their own. */
  inWorkspace: boolean;
}) {
  const workspaceId = inWorkspace && workspace ? workspace.id : null;
  const { drafts, remove } = useDrafts();
  const view = useView(workspaceId);
  const [search, setSearch] = useState("");
  const searching = search.trim() !== "";
  const { counts, shown } = lookThrough(bugs, view === "drafts" ? "all" : view, search);
  const shownDrafts = drafts?.filter((draft) => hasWords(draftTitle(draft), search));
  /** Missing until the drafts are read. */
  const amount = view === "drafts" ? shownDrafts?.length : shown.length;
  const isNew = view === "all" && bugs.length === 0;

  return (
    <Shell
      place={<SpaceMenu workspace={workspace} workspaceId={workspaceId} />}
      account={<AccountButton user={{ email }} name={name} photo={photo} onSky />}
    >
      <main>
        <Head
          name={name}
          says={amount === undefined ? "" : headline({ view, searching, shown: amount, total: bugs.length })}
          place={workspaceId ? workspace : null}
          search={search}
          // The one thing to do is then in the panel.
          onSearch={isNew ? undefined : setSearch}
          workspaceId={workspaceId}
        />
        <Panel aria-label="Videos" className={styles.panel}>
          {!email && <KeepThem />}
          <Tabs current={view} counts={{ ...counts, drafts: drafts?.length }} workspaceId={workspaceId} />
          {/* Another tab is another list, which fades in as a whole. */}
          <div key={view} className={styles.in}>
            {isNew ? (
              <First workspaceId={workspaceId} />
            ) : amount === 0 ? (
              <Empty view={view} search={searching ? search.trim() : undefined} onClear={() => setSearch("")} />
            ) : view === "drafts" ? (
              shownDrafts && <DraftList drafts={shownDrafts} onDelete={remove} />
            ) : (
              <ul className={styles.grid}>
                {shown.map((bug) => (
                  <li key={bug.id}>
                    <BugCard bug={bug} />
                  </li>
                ))}
                {view === "all" && !searching && shown.length < 3 && (
                  <li className={styles.rest}>
                    <Another workspaceId={workspaceId} />
                  </li>
                )}
              </ul>
            )}
          </div>
        </Panel>
      </main>
    </Shell>
  );
}
