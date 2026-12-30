"use client";

import { useState } from "react";
import { Icon, type IconName } from "@/app/icons";
import { LocalTime } from "@/app/local-time";
import { StatusPill } from "@/app/marks";
import { formatTime } from "@/lib/steps";
import type { Reply, Story } from "@/lib/story";
import { findMoment, pairSteps, type Take } from "@/lib/sync";
import type { Recording } from "@/lib/types";
import { AiName } from "./ai-name";
import { EventMark } from "./event-mark";
import { ReplyRow } from "./reply-row";

type Event = {
  /** Milliseconds since the epoch. */
  at: number;
} & (
  | { text: string; icon: IconName; agent?: string | null }
  | { retake: number; verdict: Recording["verdict"]; id?: string }
  | { reply: Reply; /** Its time in the player, if it has one. */ clock?: string }
);

/** Everything that happened, the oldest first. `playedIn` is what plays when a reply is pressed. */
export function eventsOf(
  { createdAt, claims, retakes, replies }: Omit<Story, "retakes"> & {
    retakes: (Pick<Recording, "createdAt" | "verdict"> & { id?: string })[];
  },
  playedIn: (reply: Reply) => [before: Take, after: Take],
): Event[] {
  return [
    { at: createdAt, text: "Bug recorded", icon: "recorded" as const },
    ...claims.map((claim) => ({ ...claim, text: "Marked as fixed", icon: "check" as const })),
    ...retakes.map(({ id, createdAt, verdict }, i) => ({ at: createdAt, retake: i + 1, verdict, id })),
    ...replies.map((reply) => {
      const moment = findMoment(pairSteps(...playedIn(reply)), reply);
      return { at: reply.createdAt, reply, clock: moment ? formatTime(moment.time, true) : undefined };
    }),
  ].sort((a, b) => a.at - b.at);
}

/** With `onOpen` the retakes can be opened, and `open` is the one on the screen. */
export function Activity({
  events,
  open,
  onOpen,
  onJump,
  onDelete,
  children,
}: {
  events: Event[];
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
    <section aria-labelledby="activity" className="activity">
      <h2 id="activity" className="px-4 pt-4 pb-2 font-semibold">
        Activity
      </h2>
      <div className="newest">
        <ol className="px-4 pb-2">
          {events.map((event, i) => (
            <li key={("reply" in event && event.reply.id) || i} className="event">
              {"reply" in event ? (
                <ReplyRow {...event} onJump={() => onJump(event.reply)} onDelete={onDelete && remove} />
              ) : "retake" in event ? (
                <RetakeRow {...event} open={open} onOpen={onOpen} />
              ) : (
                <>
                  <EventMark>
                    <Icon name={event.icon} className="size-3.5" />
                  </EventMark>
                  <EventLine at={event.at}>
                    {event.text}
                    {event.agent && <AiName name={event.agent} />}
                  </EventLine>
                </>
              )}
            </li>
          ))}
        </ol>
      </div>
      {problem && (
        <p role="alert" className="px-4 pt-3 text-sm font-semibold">
          The reply was not deleted. {problem}
        </p>
      )}
      {children}
    </section>
  );
}

const EventLine = ({ at, children }: { at: number; children: React.ReactNode }) => (
  <div className="flex min-h-7 min-w-0 flex-wrap items-center gap-x-2">
    {children}
    <span className="ml-auto text-muted">
      <LocalTime ms={at} />
    </span>
  </div>
);

function RetakeRow({
  at,
  retake,
  verdict,
  id,
  open,
  onOpen,
}: Extract<Event, { retake: number }> & { open?: string; onOpen?(id: string): void }) {
  const name = `Retake ${retake}`;
  return (
    <>
      <EventMark solid={verdict === "fixed"}>
        <Icon name="again" className="size-3.5" />
      </EventMark>
      <EventLine at={at}>
        {id && onOpen ? (
          <button
            type="button"
            aria-current={id === open || undefined}
            onClick={() => {
              onOpen(id);
              scrollTo(0, 0);
            }}
            className="tap -mx-2 -my-2 min-h-tap rounded-xl px-2 underline decoration-strong underline-offset-4 aria-[current]:font-semibold aria-[current]:no-underline"
          >
            {name}
          </button>
        ) : (
          <span>{name}</span>
        )}
        {verdict ? <StatusPill status={verdict} /> : <span className="text-muted">No result yet</span>}
      </EventLine>
    </>
  );
}
