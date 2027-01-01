import Link from "next/link";
import { useRef } from "react";
import { Icon } from "@/app/icons";
import { Initial } from "@/app/marks";
import { Line, Menu, ROW } from "@/app/menu";
import styles from "./space-menu.module.css";
import { addressOf } from "./tabs";

export type Place = { id: string; name: string; /** How many people are in it. */ members: number };

/** "My videos" or the workspace, and the way to the other one. */
export function SpaceMenu({ workspace, workspaceId }: { /** Missing until it is known. */ workspace?: Place | null; workspaceId: string | null }) {
  const menu = useRef<HTMLDivElement>(null);
  const close = () => menu.current?.hidePopover();
  const mine = { id: null, name: "My videos" };
  const open = workspaceId === null ? mine : workspace;
  return (
    <Menu
      ref={menu}
      id="space"
      label={`Workspace: ${open?.name ?? "loading"}. Switch or create`}
      button={styles.space}
      picture={
        <>
          <span className="truncate">{open?.name}</span>
          <Icon name="choose" className="size-4" />
        </>
      }
    >
      {[mine, ...(workspace ? [workspace] : [])].map(({ id, name }) => (
        <Link key={id} href={addressOf("all", id)} aria-current={id === workspaceId ? "page" : undefined} className={ROW} onClick={close}>
          <span className={styles.letter} data-mine={id === null || undefined}>
            {id === null ? <Icon name="videos" className="size-4.5" /> : <Initial name={name} />}
          </span>
          <span className="truncate">{name}</span>
          {id === workspaceId && <Icon name="check" className="ml-auto" />}
        </Link>
      ))}
      {workspace === null && (
        <>
          <Line />
          <Link href="/workspace" className={ROW} onClick={close}>
            <Icon name="add" />
            Create a workspace
          </Link>
        </>
      )}
      {workspaceId && (
        <>
          <Line />
          <Link href="/workspace" className={ROW} onClick={close}>
            <Icon name="people" />
            Members and invite
          </Link>
        </>
      )}
    </Menu>
  );
}
