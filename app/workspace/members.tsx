"use client";

import { removeMember } from "@/app/workspace-actions";
import type { Member } from "@/lib/workspaces";
import { Ask } from "./ask";

/** The owner can remove everyone but themselves. */
export const Members = ({ members, you, canRemove }: { members: Member[]; you: string; canRemove: boolean }) => (
  <ul>
    {members.map(({ id, name, isOwner }) => (
      <li
        key={id}
        className="flex min-h-17 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-3 first:-mt-3 last:border-0"
      >
        <span className="min-w-0 wrap-anywhere">
          <span className="font-semibold">{name}</span>
          {id === you && <span className="text-muted"> (you)</span>}
          {isOwner && <span className="block text-sm text-muted">Owner</span>}
        </span>
        {canRemove && !isOwner && (
          <Ask
            label="Remove"
            name={`Remove ${name}`}
            title={`Remove ${name}?`}
            text="They can no longer open this workspace. The videos they made stay, and the invite link changes."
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
