import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { deleteReport } from "@/app/actions";
import { Dialog } from "@/app/dialog";
import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { Line, Menu, ROW, ROW_RED } from "@/app/menu";
import { say } from "@/app/message";
import type { Bug } from "@/lib/library-rules";

/** The "..." of a card: open it, and for whoever may, rename and delete it. */
export function CardMenu({ bug, onOpen, onRename }: { bug: Bug; onOpen(): void; onRename(): void }) {
  const menu = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const close = () => menu.current?.hidePopover();
  return (
    <>
      <Menu below ref={menu} id={`more-${bug.id}`} label={`More: ${bug.title}`} button={`${light.quiet} ${light.round}`} picture={<Icon name="more" />}>
        <Link href={`/report/${bug.id}`} className={ROW} onNavigate={onOpen}>
          <Icon name="go" />
          Open
        </Link>
        {bug.manage && (
          <>
            <button
              type="button"
              className={ROW}
              onClick={() => {
                close();
                onRename();
              }}
            >
              <Icon name="rename" />
              Rename
            </button>
            <Line />
            <button
              type="button"
              className={ROW_RED}
              onClick={() => {
                close();
                dialog.current?.showModal();
              }}
            >
              <Icon name="delete" />
              Delete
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
          await deleteReport(bug.id);
          router.refresh();
          say("Video deleted");
        }}
      />
    </>
  );
}
