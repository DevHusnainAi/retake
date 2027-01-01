"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Face, LightPage } from "@/app/light/frame";
import { LocalTime } from "@/app/local-time";
import { StatusPill } from "@/app/marks";
import type { commentOnLink } from "@/app/reply-actions";
import type { NewReply } from "@/lib/reply-rules";
import type { Status } from "@/lib/report-rules";
import type { Reply } from "@/lib/story";
import { findMoment, pairSteps } from "@/lib/sync";
import type { Playable, Sender } from "@/lib/types";
import { watchedBy } from "@/lib/watch-words";
import { Comments } from "./comments";
import { colorsOf, REACTIONS } from "./people";
import { PairPlayer } from "./pair-player";
import { Player, type PlayerRef } from "./player";
import { useReplies } from "./use-replies";
import css from "./watch.module.css";

/** A comment with its place in the video. Null when it is about the whole video. */
export type Placed = Said & {
  time: number | null;
  hue: number;
  /** It was written on this retake, which is not the one on the screen. */
  away?: Retake;
};

/** With a photo of who said it. So far only the sample has them. */
export type Said = Reply & { photo?: string };

/** Its number counts from 1. */
export type Retake = { video: Playable; number: number };

/** What only the people of a video can do in its room. Everyone else has just the link. */
export type Team = {
  /** The retake that a comment was written on. */
  retakeOf(comment: Reply): Retake | undefined;
  /** Puts this retake on the screen. */
  show(retake: Retake): void;
  remove(id: string): Promise<void>;
};

/** The video, next to its retake when there is one, and what people say about it. */
export function Room({
  ref,
  video,
  retake,
  saved,
  name,
  send: sendTo,
  team,
  isSample,
  isClosed,
  children,
}: {
  ref?: React.RefObject<PlayerRef | null>;
  video: Playable;
  retake?: Retake;
  saved: Said[];
  /** Of someone who is signed in. */
  name?: string;
  send(comment: NewReply): ReturnType<typeof commentOnLink>;
  team?: Team;
  isSample?: boolean;
  /** Nobody can comment. */
  isClosed?: boolean;
  /** Between the video and the comments. */
  children?: React.ReactNode;
}) {
  const own = useRef<PlayerRef>(null);
  const player = ref ?? own;
  /** In quarters, so that the comments are not drawn again for every frame. */
  const [now, setNow] = useState(0);
  const [burst, setBurst] = useState(false);
  const { replies, send, remove } = useReplies(saved, { fromLink: !team, send: sendTo, remove: team?.remove });
  const segments = pairSteps(video, retake?.video ?? video);

  const colors = colorsOf(replies);
  const placed: Placed[] = replies
    .map((reply) => {
      const on = team?.retakeOf(reply);
      const away = on && on.number !== retake?.number ? on : undefined;
      const time = findMoment(away ? pairSteps(video, away.video) : segments, reply)?.time ?? null;
      return { ...reply, hue: colors.get(reply.name)!, time, away };
    })
    .toSorted((a, b) => (a.time ?? -1) - (b.time ?? -1));
  const here = placed.filter(({ away }) => !away);
  const isReaction = ({ text }: Placed) => REACTIONS.includes(text);

  function goTo({ time, away }: Placed) {
    // The player of another retake has to be there before it can go anywhere.
    if (away) flushSync(() => team!.show(away));
    player.current?.seek(time!);
  }

  function post(text: string, name: string, time: number) {
    if (REACTIONS.includes(text)) {
      setBurst(true);
      setTimeout(() => setBurst(false), 1800);
    }
    const { step, start } = segments.findLast((segment) => segment.start <= time) ?? segments[0];
    return send({ text, name, retake: retake?.number ?? null, step, seconds: Math.max(0, time - start) });
  }

  return (
    <>
      {retake ? (
        <PairPlayer
          key={retake.number}
          ref={player}
          before={video}
          after={retake.video}
          marks={here}
          burst={burst}
          onNow={setNow}
        />
      ) : (
        <Player
          ref={player}
          video={video}
          segments={segments}
          marks={here}
          burst={burst}
          onNow={setNow}
          isSample={isSample}
          withSteps={!isSample}
        />
      )}
      {children}
      <Comments
        // A team sees who reacted, and can delete that too.
        comments={team ? placed : placed.filter((reply) => !isReaction(reply))}
        reactions={placed.filter(isReaction)}
        now={now}
        retake={retake?.number}
        known={name}
        player={player}
        isTeam={!!team}
        onGo={goTo}
        onDelete={team && remove}
        onPost={isClosed ? undefined : post}
      />
    </>
  );
}

/** Gets a smaller size. */
export const isLong = (title: string) => title.length > 44;

/** The page of a video, for whoever has the link and for the people it belongs to. */
export function Watch({
  title,
  heading,
  status,
  fills,
  createdAt,
  sender,
  watched,
  note,
  actions,
  above,
  onPlay,
  children,
}: {
  title: string;
  /** In place of the plain title, for whoever can change it. */
  heading?: React.ReactNode;
  /** Said beside the title. */
  status?: Status;
  /** "Done" was just pressed. */
  fills?: boolean;
  /** Missing until it is known. */
  createdAt?: number;
  /** Who recorded it. Null when they never gave a name. */
  sender?: Sender | null;
  /** How many people watched it, for whoever made it. */
  watched?: number;
  /** Below the title, in place of who made it and when. */
  note?: React.ReactNode;
  /** At the right end of the top bar. */
  actions?: React.ReactNode;
  /** Above the page. */
  above?: React.ReactNode;
  /** A video in it really plays. */
  onPlay?(): void;
  /** The room, and what is below it. */
  children: React.ReactNode;
}) {
  return (
    <LightPage above={above} actions={actions}>
      <main className={css.main} data-video onPlayingCapture={onPlay}>
        <div className={css.title}>
          {heading || (
            // Focus: a press on a phone shows all of a title that was cut short there.
            <h1 data-long={isLong(title) || undefined} tabIndex={isLong(title) ? 0 : undefined}>
              {title}
            </h1>
          )}
          {note ?? (
            <div className={css.about}>
              {/* "Waiting" says nothing that the row below the video does not. */}
              {status && status !== "open" && (
                <div role="status" className={css.status}>
                  <StatusPill status={status} fills={fills} />
                </div>
              )}
              {sender && <Face {...sender} />}
              {sender && <b>{sender.name}</b>}
              {createdAt !== undefined && <LocalTime ms={createdAt} dateOnly />}
              {!!watched && <span className={css.watched}>{watchedBy(watched)}</span>}
            </div>
          )}
        </div>
        {children}
      </main>
    </LightPage>
  );
}
