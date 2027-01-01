"use client";

import { useTransition } from "react";
import { useSignOut } from "@/app/account";
import { RowWords } from "./row";
import styles from "./row.module.css";

export function SignOutRow() {
  const { signOut, problem } = useSignOut();
  const [busy, start] = useTransition();
  return (
    <button type="button" className={styles.row} disabled={busy} onClick={() => start(signOut)}>
      <RowWords title={busy ? "Signing out…" : "Sign out"} icon="signOut" />
      {problem && <span role="alert">{problem}</span>}
    </button>
  );
}
