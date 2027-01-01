"use client";

import Link from "next/link";
import { draftTitle, useDrafts } from "@/app/drafts";
import light from "@/app/light/light.module.css";
import css from "./unfinished.module.css";

/** A recording on this device that was never shared. */
export function Unfinished() {
  const { drafts } = useDrafts();
  const draft = drafts?.[0];
  if (!draft) return null;
  return (
    <section aria-label="Unfinished recording" className={css.unfinished}>
      <p>
        <b>{draftTitle(draft)}</b> is not shared yet.
      </p>
      <Link href={`/edit/${draft.id}`} className={light.quiet}>
        Continue
      </Link>
    </section>
  );
}
