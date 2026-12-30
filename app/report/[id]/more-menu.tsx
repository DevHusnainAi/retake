"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteReport } from "@/app/actions";
import type { Report } from "@/lib/types";
import { LinkSwitch } from "./link-switch";

const ROW = "tap flex min-h-11 w-full items-center rounded-xl px-3 text-left whitespace-nowrap";

/** What is rarely needed: the link, and deleting. The browser closes it on Escape and on a press beside it. */
export function MoreMenu({ report }: { report: Report }) {
  const menu = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  /** Under the button, because it lies above the whole page. */
  function place(event: React.MouseEvent<HTMLButtonElement>) {
    const { bottom, right } = event.currentTarget.getBoundingClientRect();
    Object.assign(menu.current!.style, {
      top: `${bottom + 4}px`,
      right: `${document.documentElement.clientWidth - right}px`,
    });
  }

  return (
    <>
      <button
        type="button"
        aria-label="More"
        popoverTarget="more"
        onClick={place}
        className="tap grid size-11 place-items-center rounded-xl max-md:-mr-2.5"
      >
        <svg viewBox="0 0 24 24" className="size-6 fill-current" aria-hidden="true">
          <circle cx="5" cy="12" r="1.75" />
          <circle cx="12" cy="12" r="1.75" />
          <circle cx="19" cy="12" r="1.75" />
        </svg>
      </button>
      <div
        ref={menu}
        id="more"
        popover="auto"
        className="fixed inset-auto min-w-44 rounded-xl border border-line bg-soft p-1.5 text-ink"
      >
        <LinkSwitch report={report} className={ROW} onDone={() => menu.current?.hidePopover()} />
        <button
          type="button"
          className={ROW}
          onClick={() => {
            menu.current?.hidePopover();
            dialog.current?.showModal();
          }}
        >
          Delete
        </button>
      </div>
      <DeleteDialog ref={dialog} reportId={report.id} />
    </>
  );
}

function DeleteDialog({ ref, reportId }: { ref: React.RefObject<HTMLDialogElement | null>; reportId: string }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [busy, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      setFailed(false);
      try {
        await deleteReport(reportId);
        router.replace("/");
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    });

  return (
    <dialog
      ref={ref}
      aria-labelledby="delete"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-line bg-soft p-5 text-ink backdrop:bg-background/80"
    >
      <h2 id="delete" className="text-lg font-semibold">
        Delete this bug for good?
      </h2>
      <p className="mt-1 text-muted">Its videos, its replies and its link go too.</p>
      {failed && (
        <p role="alert" className="mt-3 font-semibold">
          That did not work. Check your connection and try again.
        </p>
      )}
      <div className="mt-5 flex gap-3 *:flex-1">
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => ref.current?.close()}>
          Keep it
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={remove}>
          {busy ? "Deleting…" : "Yes, delete"}
        </button>
      </div>
    </dialog>
  );
}
