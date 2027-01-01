import { useRouter } from "next/navigation";
import { useRef } from "react";
import { Dialog } from "@/app/dialog";
import { say } from "@/app/message";
import css from "@/app/record/record.module.css";
import { deleteDraft } from "@/lib/local";
import type { Draft } from "@/lib/types";

/** Where the same thing is recorded again. */
export const studioOf = ({ reportId }: Draft) => (reportId ? `/report/${reportId}/retake` : "/record");

/** Deletes the recording after a question, and goes back to record it again. */
export function Discard({ draft, disabled }: { draft: Draft; disabled?: boolean }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={css.discard} disabled={disabled} onClick={() => dialog.current?.showModal()}>
        Delete and record again
      </button>
      <Dialog
        ref={dialog}
        title="Delete this recording?"
        text="Nobody has seen it yet, and it goes for good. Then you can record again."
        yes="Delete recording"
        busyText="Deleting…"
        onYes={async () => {
          await deleteDraft(draft.id);
          router.replace(studioOf(draft));
          say("Recording deleted");
        }}
      />
    </>
  );
}
