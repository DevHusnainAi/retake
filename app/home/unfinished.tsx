"use client";

import { DraftList, useDrafts } from "@/app/drafts";
import styles from "./home.module.css";

/** Recordings on this device that were never saved. */
export function Unfinished() {
  const { drafts, remove } = useDrafts();
  if (!drafts?.length) return null;
  return (
    <section aria-label="Unfinished recordings" className={`${styles.wide} ${styles.unfinished}`}>
      <DraftList drafts={drafts} onDelete={remove} />
    </section>
  );
}
