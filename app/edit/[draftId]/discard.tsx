import { useRouter } from "next/navigation";
import { useState } from "react";
import css from "@/app/record/record.module.css";
import { deleteDraft } from "@/lib/local";
import type { Draft } from "@/lib/types";

/** Where the same thing is recorded again. */
export const studioOf = ({ reportId }: Draft) => (reportId ? `/report/${reportId}/retake` : "/record");

/** Deletes the recording after a second press. */
export function Discard({ draft, disabled }: { draft: Draft; disabled?: boolean }) {
  const router = useRouter();
  const [asks, setAsks] = useState(false);
  return asks ? (
    <button
      type="button"
      className={css.discard}
      disabled={disabled}
      onBlur={() => setAsks(false)}
      onClick={async () => {
        await deleteDraft(draft.id);
        router.replace(studioOf(draft));
      }}
    >
      Press again to delete it
    </button>
  ) : (
    <button type="button" className={css.discard} disabled={disabled} onClick={() => setAsks(true)}>
      Delete and record again
    </button>
  );
}
