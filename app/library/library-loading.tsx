"use client";

import { useSearchParams } from "next/navigation";
import { useDrafts } from "@/app/drafts";
import { viewOf } from "@/lib/library-rules";
import { Frame } from "./frame";
import styles from "./library.module.css";

/** The library before its bugs are there. Nothing in it can be pressed yet. */
export function LibraryLoading({ email }: { email?: string }) {
  const address = useSearchParams();
  const { drafts = [] } = useDrafts();
  const view = viewOf(address.get("show"));
  return (
    <>
      <p role="status" className="sr-only">
        Loading your videos…
      </p>
      <div inert>
        <Frame
          view={view}
          drafts={drafts.length}
          workspaceId={address.get("in")}
          email={email}
          search=""
          onSearch={() => {}}
        >
          {view !== "drafts" && (
            <div className={styles.grid}>
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} className={styles.bug}>
                  <span className={styles.take} />
                </span>
              ))}
            </div>
          )}
        </Frame>
      </div>
    </>
  );
}
