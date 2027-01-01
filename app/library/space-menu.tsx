import { addressOf } from "@/lib/library-rules";
import Link from "next/link";
import { useRef } from "react";
import { Icon } from "@/app/icons";
import { Initial } from "@/app/marks";
import { Line, Menu, ROW } from "@/app/menu";
import styles from "./space-menu.module.css";

export type Place = { id: string; name: string; /** How many people are in it. */ members: number };

/** Their own videos or the ones of the workspace, and the way to the other one. Only for someone who is in a workspace. */
export function SpaceMenu({ workspace, workspaceId }: { workspace: Place; workspaceId: string | null }) {
  const menu = useRef<HTMLDivElement>(null);
  const close = () => menu.current?.hidePopover();
  const mine = { id: null, name: "My videos" };
  const open = workspaceId === null ? mine : workspace;
  return (
    <Menu
      ref={menu}
      id="space"
      label={`Workspace: ${open.name}. Switch`}
      button={styles.space}
      picture={
        <>
          <span className="truncate">{open.name}</span>
          <Icon name="choose" className="size-4" />
        </>
      }
    >
      {[mine, workspace].map(({ id, name }) => (
        <Link key={id} href={addressOf("all", id)} aria-current={id === workspaceId ? "page" : undefined} className={ROW} onClick={close}>
          <span className={styles.letter} data-mine={id === null || undefined}>
            {id === null ? <Icon name="videos" className="size-4.5" /> : <Initial name={name} />}
          </span>
          <span className="truncate">{name}</span>
          {id === workspaceId && <Icon name="check" className="ml-auto" />}
        </Link>
      ))}
      <Line />
      <Link href="/workspace" className={ROW} onClick={close}>
        <Icon name="people" />
        Members and invite
      </Link>
    </Menu>
  );
}
