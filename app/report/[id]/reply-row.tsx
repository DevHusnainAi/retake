"use client";

import { useState } from "react";
import { LocalTime } from "@/app/local-time";
import type { Reply } from "@/lib/story";

/** One reply in the story. Press it to see its moment. */
export function ReplyRow({
  reply: { id, name, text, fromLink, createdAt },
  clock,
  onJump,
  onDelete,
}: {
  reply: Reply;
  /** Its time in the player. */
  clock: string;
  onJump(): void;
  onDelete?(id: string): void;
}) {
  return (
    <div className="flex items-start gap-1">
      <button type="button" onClick={onJump} className="tap min-h-12 min-w-0 flex-1 py-3 text-left">
        <span className="flex flex-wrap gap-x-3">
          <span className="min-w-0 wrap-anywhere">
            {name}
            {fromLink && <span className="text-muted">, from the link</span>}
          </span>
          <span className="text-muted tabular-nums">{clock}</span>
          <span className="text-sm leading-6 sm:ml-auto text-muted">
            <LocalTime ms={createdAt} />
          </span>
        </span>
        <span className="mt-0.5 block wrap-anywhere">{text}</span>
      </button>
      {id && onDelete && <DeleteButton name={name} onDelete={() => onDelete(id)} />}
    </div>
  );
}

/** Asks once more in the same place, because a reply cannot come back. */
function DeleteButton({ name, onDelete }: { name: string; onDelete(): void }) {
  const [sure, setSure] = useState(false);
  return (
    <button
      type="button"
      aria-label={sure ? `Yes, delete the reply from ${name}` : `Delete the reply from ${name}`}
      className={`link mt-0.5 shrink-0 px-2 text-sm ${sure ? "font-semibold" : "text-muted"}`}
      onClick={() => (sure ? onDelete() : setSure(true))}
      onBlur={() => setSure(false)}
    >
      {sure ? "Yes, delete" : "Delete"}
    </button>
  );
}
