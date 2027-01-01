"use client";

import { Portrait } from "@/app/light/frame";
import { colored, colorsOf } from "@/app/r/[token]/people";
import { removeMember } from "@/app/workspace-actions";
import type { Member } from "@/lib/workspaces";
import { Ask } from "./ask";
import styles from "./workspace.module.css";

/** The owner can remove everyone but themselves. */
export function Members({
  members,
  photos,
  you,
  canRemove,
}: {
  members: Member[];
  photos: Record<string, string>;
  you: string;
  canRemove: boolean;
}) {
  const hues = colorsOf(members.map(({ id }, i) => ({ name: id, createdAt: i })));
  return (
    <ul className={styles.members}>
      {members.map(({ id, name, isOwner }) => (
        <li key={id}>
          <span aria-hidden="true" className={styles.face} style={colored(hues.get(id)!)}>
            <Portrait name={name} photo={photos[id]} />
          </span>
          <div className={styles.who}>
            <p dir="auto">{name}</p>
            <p>{[id === you && "You", isOwner && "Owner"].filter(Boolean).join(", ") || "Member"}</p>
          </div>
          {canRemove && !isOwner && (
            <Ask
              label="Remove"
              name={`Remove ${name}`}
              title={`Remove ${name}?`}
              text="They can no longer open this workspace. The videos they made stay, and the invite link changes."
              no="Cancel"
              yes="Remove"
              busyText="Removing…"
              icon="person"
              onYes={() => removeMember(id)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
