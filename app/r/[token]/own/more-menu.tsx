"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteReport } from "@/app/actions";
import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { Menu, ROW } from "@/app/menu";
import { CopyForAi } from "@/app/r/[token]/copy-for-ai";
import type { BugForAi } from "@/lib/for-ai";
import type { Report } from "@/lib/types";
import { LinkSwitch } from "./link-switch";

/** What is rarely needed: the video as text for an AI, the link, and deleting. */
export function MoreMenu({
  report,
  forAi,
}: {
  report: Report;
  /** Missing for a plain video. */
  forAi: BugForAi | false;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const hasText = forAi && forAi.status !== "fixed";
  if (!hasText && !report.canManage) return null;
  return (
    <>
      <Menu ref={menu} id="more" label="More" button={`${light.quiet} ${light.round}`} picture={<Icon name="more" />}>
        {hasText && <CopyForAi bug={forAi} token={report.linkOn ? report.shareToken : null} className={ROW} />}
        {report.canManage && (
          <>
            {/* While it is off, the button to turn it on is on the page. */}
            {report.linkOn && <LinkSwitch report={report} className={ROW} onDone={() => menu.current?.hidePopover()} />}
            <button
              type="button"
              className={ROW}
              onClick={() => {
                menu.current?.hidePopover();
                dialog.current?.showModal();
              }}
            >
              <Icon name="delete" className="size-4.5" />
              Delete
            </button>
          </>
        )}
      </Menu>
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
      className="pop m-auto w-[min(26rem,calc(100vw-2rem))] p-5"
    >
      <h2 id="delete" className="text-lg font-semibold">
        Delete this video for good?
      </h2>
      <p className="mt-1 text-muted">Its videos, its comments and its link go too.</p>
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
