"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Ask } from "@/app/workspace/ask";
import type { Contents } from "@/lib/delete-account";
import { deleteAccount } from "./actions";
import styles from "./delete-account.module.css";

/** The workspace that they own, and how many other people are in it. */
export type Own = { name: string; others: number };

/** Set while this tab deletes the account, so that nothing else empties the browser. */
const DELETING = "retake-deleting";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function DeleteAccount({ bugs, videos, own }: Contents & { own?: Own }) {
  if (own && own.others > 0) {
    return (
      <div className={styles.first}>
        <p>
          You own the workspace “{own.name}”, and {own.others === 1 ? "one other person is" : `${own.others} other people are`} in it.
          Remove them first.
        </p>
        <Link href="/workspace">See the members</Link>
      </div>
    );
  }
  const goes = bugs > 0 ? `your ${count(bugs, "video")} (${count(videos, "recording")}) with their links and comments, ` : "";
  return (
    <Ask
      label="Delete account"
      title="Delete your account?"
      text={`This cannot be undone. Deleted: ${goes}your sign-in, photo, AI keys and what is not shared in this browser.`}
      no="Cancel"
      yes="Delete account"
      busyText="Deleting…"
      onYes={async (fields) => {
        sessionStorage.setItem(DELETING, "1");
        const answer = await deleteAccount(fields!);
        sessionStorage.removeItem(DELETING); // only a redirect gets past this
        return answer;
      }}
    >
      <div className={styles.fields}>
        {own && <p>Your workspace “{own.name}” goes too. Videos that others made in it go back to them.</p>}
        <p>Your comments and retakes on other people’s videos stay.</p>
        <label>
          Your password
          <input name="current" type="password" required autoComplete="current-password" className="field" />
        </label>
      </div>
    </Ask>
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
