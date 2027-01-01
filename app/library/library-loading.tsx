"use client";

import { useSearchParams } from "next/navigation";
import { AccountButton } from "@/app/account-button";
import { useDrafts } from "@/app/drafts";
import { Panel, Shell } from "@/app/light/shell";
import { viewOf } from "@/lib/library-rules";
import card from "./card.module.css";
import { Head } from "./head";
import styles from "./library.module.css";
import { SpaceMenu } from "./space-menu";
import { Tabs } from "./tabs";

/** The library before its videos are there, in the same shapes. Nothing in it can be pressed yet. */
export function LibraryLoading({ email, name }: { email?: string; name?: string }) {
  const address = useSearchParams();
  const { drafts } = useDrafts();
  const view = viewOf(address.get("show"));
  const workspaceId = address.get("in");
  return (
    <>
      <p role="status" className="sr-only">
        Loading your videos…
      </p>
      <div inert>
        <Shell place={<SpaceMenu workspaceId={workspaceId} />} account={<AccountButton user={{ email }} name={name} onSky />}>
          <main>
            <Head name={name} says="" search="" onSearch={() => {}} workspaceId={workspaceId} />
            <Panel className={styles.panel}>
              <Tabs current={view} counts={{ drafts: drafts?.length }} workspaceId={workspaceId} />
              <div className={styles.grid}>
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className={`${card.card} ${styles.ghost}`} style={{ "--i": i } as React.CSSProperties}>
                    <div className={card.take} />
                    <i />
                    <i />
                  </div>
                ))}
              </div>
            </Panel>
          </main>
        </Shell>
      </div>
    </>
  );
}
