"use client";

import { useState } from "react";
import { LocalTime } from "@/app/local-time";
import { STATUS_TEXT } from "@/lib/report-rules";
import { formatTime } from "@/lib/steps";
import type { Reply, Story as SavedStory } from "@/lib/story";
import { findMoment, pairSteps, type Take } from "@/lib/sync";
import type { Recording } from "@/lib/types";
import { ReplyRow } from "./reply-row";

type StoryEvent = {
  /** Milliseconds since the epoch. */
  at: number;
} & (
  | {
      text: string;
      result?: string;
      /** The retake that this event opens. */
      opens?: string;
    }
  | { reply: Reply; /** Its time in the player, if it has one. */ clock?: string }
);

/** Everything that happened, the oldest first. `playedIn` is what plays when a reply is pressed. */
export function storyOf(
  { createdAt, claims, retakes, replies }: Omit<SavedStory, "retakes"> & {
    retakes: (Pick<Recording, "createdAt" | "verdict"> & { id?: string })[];
  },
  playedIn: (reply: Reply) => [before: Take, after: Take],
): StoryEvent[] {
  return [
    { at: createdAt, text: "Bug recorded" },
    ...claims.map((at) => ({ at, text: "Marked as fixed" })),
    ...retakes.map(({ id, createdAt, verdict }, i) => ({
      at: createdAt,
      text: `Retake ${i + 1}`,
      result: verdict ? STATUS_TEXT[verdict] : "No result yet",
      opens: id,
    })),
    ...replies.map((reply) => {
      const moment = findMoment(pairSteps(...playedIn(reply)), reply);
      return { at: reply.createdAt, reply, clock: moment ? formatTime(moment.time, true) : undefined };
    }),
  ].sort((a, b) => a.at - b.at);
}

/** With `onOpen` the retakes can be opened, and `open` is the one on the screen. */
export function Story({
  events,
  open,
  onOpen,
  onJump,
  onDelete,
  children,
}: {
  events: StoryEvent[];
  open?: string;
  onOpen?(id: string): void;
  onJump(reply: Reply): void;
  /** Resolves to what went wrong, or null. */
  onDelete?(replyId: string): Promise<string | null>;
  /** At the end: where a reply is written. */
  children: React.ReactNode;
}) {
  const [problem, setProblem] = useState<string | null>(null);

  async function remove(replyId: string) {
    setProblem(null);
    setProblem((await onDelete?.(replyId)) ?? null);
  }

  return (
    <section aria-labelledby="story">
      <h2 id="story" className="mb-2 font-semibold">
        Story
      </h2>
      <ol className="divide-y divide-line border-y border-line">
        {events.map((event, i) =>
          "reply" in event ? (
            <li key={event.reply.id ?? i}>
              <ReplyRow {...event} onJump={() => onJump(event.reply)} onDelete={onDelete && remove} />
            </li>
          ) : (
            <li key={i}>
              <EventRow {...event} open={open} onOpen={onOpen} />
            </li>
          ),
        )}
      </ol>
      {problem && (
        <p role="alert" className="mt-3 text-sm font-bold">
          The reply was not deleted. {problem}
        </p>
      )}
      {children}
    </section>
  );
}

function EventRow({
  at,
  text,
  result,
  opens,
  open,
  onOpen,
}: Exclude<StoryEvent, { reply: Reply }> & { open?: string; onOpen?(id: string): void }) {
  const row = (
    <>
      <span>{text}</span>
      {result && <span className="text-muted">{result}</span>}
      <span className="ml-auto text-sm font-normal text-muted">
        <LocalTime ms={at} />
      </span>
    </>
  );
  const look = "flex min-h-11 w-full flex-wrap items-center gap-x-3 py-2 text-left";
  if (!opens || !onOpen) return <div className={look}>{row}</div>;
  return (
    <button
      type="button"
      aria-current={opens === open || undefined}
      onClick={() => onOpen(opens)}
      className={`tap ${look} aria-[current]:font-semibold`}
    >
      {row}
    </button>
  );
}
