"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Dialog } from "@/app/dialog";
import type { Contents } from "@/lib/delete-account";
import { deleteAccount } from "./actions";
import styles from "./delete-account.module.css";
import { RowWords } from "./row";
import rows from "./row.module.css";

/** The workspace that they own, and how many other people are in it. */
export type Own = { name: string; others: number };

/** Set while this tab deletes the account, so that nothing else empties the browser. */
const DELETING = "retake-deleting";

/** The last row, which asks at once. `videos` is missing while the page is on its way. */
export function DeleteAccount({ videos, own }: Partial<Contents> & { own?: Own }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const others = own?.others ?? 0;
  const goes = !videos ? "" : videos === 1 ? "your video with its link and comments, " : `your ${videos} videos with their links and comments, `;
  return (
    <div>
      <button type="button" className={rows.row} onClick={() => ref.current?.showModal()}>
        <RowWords title="Delete account" />
      </button>
      <Dialog
        ref={ref}
        title="Delete your account?"
        text={
          others > 0
            ? `You own the workspace “${own?.name}”, and ${others === 1 ? "one other person is" : `${others} other people are`} in it. Remove them first.`
            : `This deletes ${goes}your photo, your AI keys and your drafts in this browser. It cannot be undone.`
        }
        no="Cancel"
        yes={others > 0 ? "See the members" : "Delete account"}
        busyText={others > 0 ? "Opening…" : "Deleting…"}
        onYes={async (fields) => {
          if (others > 0) return router.push("/workspace");
          sessionStorage.setItem(DELETING, "1");
          const answer = await deleteAccount(fields!);
          sessionStorage.removeItem(DELETING); // only a redirect gets past this
          return answer;
        }}
      >
        {others === 0 && (
          <div className={styles.fields}>
            <p>Your comments and recordings on the videos of other people stay.</p>
            {own && <p>Your workspace “{own.name}” goes too. Videos that others made in it go back to them.</p>}
            <label>
              Your password
              <input name="current" type="password" required autoComplete="current-password" className="field" />
            </label>
          </div>
        )}
      </Dialog>
    </div>
  );
}

/** The recordings and the name that are kept in this browser. Only right after the account was deleted. */
export function Forget() {
  useEffect(() => {
    if (!sessionStorage.getItem(DELETING)) return;
    sessionStorage.removeItem(DELETING);
    localStorage.removeItem("retake-name");
    indexedDB.deleteDatabase("retake");
  }, []);
  return null;
}
