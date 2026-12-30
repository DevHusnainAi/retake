"use client";

import { useState } from "react";
import { Icon } from "@/app/icons";
import { LocalTime } from "@/app/local-time";
import { Initial } from "@/app/marks";
import type { Reply } from "@/lib/story";
import { AiName } from "./ai-name";
import { EventMark } from "./event-mark";

/** One reply. Its moment is a button that goes there. */
export function ReplyRow({
  reply: { id, name, text, fromLink, agent, createdAt },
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
  return (
    <>
      <EventMark>
        <Initial name={name} />
      </EventMark>
      <div className="group min-w-0">
        <div className="flex min-h-7 items-center gap-x-2">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 wrap-anywhere">
            {agent ? <AiName name={agent} /> : <span className="font-semibold">{name}</span>}
            {fromLink && <span className="text-sm text-muted">from the link</span>}
          </p>
          <div className="ml-auto flex shrink-0 items-center text-muted">
            {id && onDelete && <DeleteButton name={name} onDelete={() => onDelete(id)} />}
            <LocalTime ms={createdAt} />
          </div>
        </div>
        {/* The time follows the last word, also of a text with many lines. */}
        <div>
          <p className="mr-1 inline whitespace-pre-line wrap-anywhere">{text}</p>{" "}
          {clock && (
            <button
              type="button"
              aria-label={`Go to ${clock}, ${name}: ${text}`}
              onClick={onJump}
              className="-my-1.5 inline-flex min-h-tap align-middle cursor-pointer items-center rounded-xl"
            >
              <span className="chip tap">
                <Icon name="play" className="size-2.5" />
                {clock}
              </span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/** Asks once more in the same place, because a reply cannot come back. */
function DeleteButton({ name, onDelete }: { name: string; onDelete(): void }) {
  const [sure, setSure] = useState(false);
  return (
    <button
      type="button"
      aria-label={sure ? `Yes, delete the reply from ${name}` : `Delete the reply from ${name}`}
      className={`tap -my-2 grid min-h-tap min-w-tap shrink-0 place-items-center rounded-xl text-sm whitespace-nowrap ${
        sure ? "px-2 font-semibold text-ink" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
      }`}
      onClick={() => (sure ? onDelete() : setSure(true))}
      onBlur={() => setSure(false)}
    >
      {sure ? "Yes, delete" : <Icon name="delete" className="size-4" />}
    </button>
  );
}
