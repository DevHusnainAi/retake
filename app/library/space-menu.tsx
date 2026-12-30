import Link from "next/link";
import { useRef } from "react";
import { Icon } from "@/app/icons";
import { Initial } from "@/app/marks";
import { Menu, ROW } from "@/app/menu";
import type { Place } from "./frame";
import styles from "./library.module.css";
import { addressOf } from "./nav";

/** "Mine" or the workspace, and the way to the other one. */
export function SpaceMenu({ workspace, workspaceId }: { workspace?: Place | null; workspaceId: string | null }) {
  const menu = useRef<HTMLDivElement>(null);
  const close = () => menu.current?.hidePopover();
  const name = workspaceId === null ? "Mine" : workspace?.name;
  const places = [{ id: null, name: "Mine" }, ...(workspace ? [workspace] : [])];
  return (
    <Menu
      ref={menu}
      id="space"
      label={`Workspace: ${name ?? "loading"}. Switch or create`}
      button={styles.space}
      className="w-60 text-ink"
      picture={
        <>
          <span className={styles.letter}>{name && <Initial name={name} />}</span>
          <span className="truncate">{name}</span>
          <Icon name="choose" className="size-4" />
        </>
      }
    >
      {places.map((place) => (
        <Link
          key={place.id}
          href={addressOf("all", place.id)}
          aria-current={place.id === workspaceId ? "page" : undefined}
          className={`${ROW} font-medium`}
          onClick={close}
        >
          <span className={styles.letter}>
            <Initial name={place.name} />
          </span>
          <span className="truncate">{place.name}</span>
          {place.id === workspaceId && <Icon name="check" className="ml-auto size-4" />}
        </Link>
      ))}
      <div className="mt-1 border-t border-line pt-1 empty:hidden">
        {workspace === null && (
          <Link href="/workspace" className={ROW} onClick={close}>
            Create a workspace
          </Link>
        )}
        {workspaceId && (
          <Link href="/workspace" className={ROW} onClick={close}>
            Members and invite
          </Link>
        )}
      </div>
    </Menu>
  );
}
