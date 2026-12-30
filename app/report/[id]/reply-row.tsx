"use client";

import { useState } from "react";
import { LocalTime } from "@/app/local-time";
import type { Reply } from "@/lib/story";

/** One reply in the story. With a time, press it to see that moment. */
export function ReplyRow({
  reply: { id, name, text, fromLink, createdAt },
  clock,
  onJump,
  onDelete,
}: {
  reply: Reply;
  /** Its time in the player, if it has one. */
  clock?: string;
  onJump(): void;
  onDelete?(id: string): void;
}) {
  const content = (
    <>
      <span className="flex flex-wrap gap-x-3">
        <span className="min-w-0 wrap-anywhere">
          {name}
          {fromLink && <span className="text-muted">, from the link</span>}
        </span>
        {clock && <span className="mono leading-6 text-muted">{clock}</span>}
        <span className="ml-auto text-sm text-muted">
          <LocalTime ms={createdAt} />
        </span>
      </span>
      <span className={`mt-0.5 block wrap-anywhere ${id && onDelete ? "pr-24" : ""}`}>{text}</span>
    </>
  );
  return (
    <div className="relative">
      {clock ? (
        <button type="button" onClick={onJump} className="tap block w-full py-2.5 text-left">
          {content}
        </button>
      ) : (
        <div className="py-2.5">{content}</div>
      )}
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
      className={`link absolute right-0 bottom-0 text-sm ${sure ? "font-semibold" : "text-muted"}`}
      onClick={() => (sure ? onDelete() : setSure(true))}
      onBlur={() => setSure(false)}
    >
      {sure ? "Yes, delete" : "Delete"}
    </button>
  );
}
