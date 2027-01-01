"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { deleteReport } from "@/app/actions";
import { Dialog } from "@/app/dialog";
import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { Line, Menu, ROW, ROW_RED } from "@/app/menu";
import { say } from "@/app/message";
import { CopyForAi } from "@/app/r/[token]/copy-for-ai";
import type { BugForAi } from "@/lib/for-ai";
import type { Report } from "@/lib/types";
import { LinkSwitch } from "./link-switch";

/** What is rarely needed: the video as text for an AI, the link, and deleting. */
export function MoreMenu({
  report,
  forAi,
  onNotYet,
}: {
  report: Report;
  /** Missing for a plain video. */
  forAi: BugForAi | false;
  /** Says that the newest recording is not it yet. Missing when that is not the question. */
  onNotYet?(): void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);

  const hasText = forAi && forAi.status !== "fixed";
  if (!hasText && !report.canManage && !onNotYet) return null;
  return (
    <>
      <Menu ref={menu} id="more" label="More" button={`${light.quiet} ${light.round}`} picture={<Icon name="more" />}>
        {onNotYet && (
          <button
            type="button"
            className={ROW}
            onClick={() => {
              menu.current?.hidePopover();
              onNotYet();
            }}
          >
            <Icon name="again" />
            Not yet
          </button>
        )}
        {hasText && <CopyForAi bug={forAi} token={report.linkOn ? report.shareToken : null} className={ROW} />}
        {report.canManage && (
          <>
            {/* While it is off, the button to turn it on is on the page. */}
            {report.linkOn && <LinkSwitch report={report} className={ROW} onDone={() => menu.current?.hidePopover()} />}
            {(onNotYet || hasText || report.linkOn) && <Line />}
            <button
              type="button"
              className={ROW_RED}
              onClick={() => {
                menu.current?.hidePopover();
                dialog.current?.showModal();
              }}
            >
              <Icon name="delete" />
              Delete video
            </button>
          </>
        )}
      </Menu>
      <Dialog
        ref={dialog}
        title="Delete this video?"
        text="Its recordings, its comments and its link go for good."
        yes="Delete video"
        busyText="Deleting…"
        onYes={async () => {
          await deleteReport(report.id);
          router.replace("/");
          say("Video deleted");
        }}
      />
    </>
  );
}
