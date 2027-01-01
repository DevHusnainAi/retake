"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { Face, LightPage } from "@/app/light/frame";
import { LocalTime } from "@/app/local-time";
import { StatusPill } from "@/app/marks";
import { commentOnLink } from "@/app/reply-actions";
import { useReplies } from "@/app/report/[id]/use-replies";
import type { NewReply } from "@/lib/reply-rules";
import type { Status } from "@/lib/report-rules";
import type { Reply } from "@/lib/story";
import { findMoment, pairSteps } from "@/lib/sync";
import type { Playable, Sender } from "@/lib/types";
import { useCopy } from "@/lib/use-copy";
import { Comments } from "./comments";
import { colorsOf, REACTIONS } from "./people";
import { PairPlayer } from "./pair-player";
import { Player, type PlayerRef } from "./player";
import css from "./watch.module.css";

/** A comment with its place in the video. Null when it is about the whole video. */
export type Placed = Said & { time: number | null; hue: number };

/** With a photo of who said it. So far only the sample has them. */
export type Said = Reply & { photo?: string };

/** The newest one only. Its number counts from 1. */
type Retake = { video: Playable; number: number };

/** The video, next to its retake when there is one, and what people say about it. */
export function Room({
  ref,
  video,
  retake,
  saved,
  name,
  send: sendTo,
  isSample,
  isClosed,
}: {
  ref?: React.RefObject<PlayerRef | null>;
  video: Playable;
  retake?: Retake;
  saved: Said[];
  /** Of someone who is signed in. */
  name?: string;
  send(comment: NewReply): ReturnType<typeof commentOnLink>;
  isSample?: boolean;
  /** Nobody can comment. */
  isClosed?: boolean;
}) {
  const own = useRef<PlayerRef>(null);
  const player = ref ?? own;
  /** In quarters, so that the comments are not drawn again for every frame. */
  const [now, setNow] = useState(0);
  const [burst, setBurst] = useState(false);
  const { replies, send } = useReplies(saved, { fromLink: true, send: sendTo });
  const segments = pairSteps(video, retake?.video ?? video);

  const colors = colorsOf(replies);
  const placed: Placed[] = replies
    .map((reply) => ({ ...reply, hue: colors.get(reply.name)!, time: findMoment(segments, reply)?.time ?? null }))
    .toSorted((a, b) => (a.time ?? -1) - (b.time ?? -1));
  const comments = placed.filter((reply) => !REACTIONS.includes(reply.text));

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
          marks={placed}
          burst={burst}
          onNow={setNow}
        />
      ) : (
        <Player
          ref={player}
          video={video}
          segments={segments}
          marks={placed}
          burst={burst}
          onNow={setNow}
          isSample={isSample}
          withSteps={!isSample}
        />
      )}
      <Comments
        comments={comments}
        reactions={placed.filter((reply) => REACTIONS.includes(reply.text))}
        now={now}
        known={name}
        player={player}
        onPost={isClosed ? undefined : post}
      />
    </>
  );
}

/** What anyone with the link sees: the video, and what people said about it. */
export function Watch({
  title,
  video,
  retake,
  status,
  createdAt,
  saved,
  name,
  sender,
  token,
  isClosed,
  above,
  children,
}: {
  token: string;
  title: string;
  video: Playable;
  retake?: Retake;
  /** Said beside the title. */
  status?: Status;
  createdAt: number;
  saved: Reply[];
  /** Of someone who is signed in. */
  name?: string;
  /** Who recorded it. Null when they never gave a name. */
  sender: Sender | null;
  /** Nobody can comment. */
  isClosed: boolean;
  /** Above the page. */
  above?: React.ReactNode;
  /** Below the video. */
  children?: React.ReactNode;
}) {
  const { state, copy } = useCopy();

  // Straight from the recorder, which copied the link already.
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("copied")) return;
    const show = setTimeout(() => {
      history.replaceState(null, "", location.pathname);
      setFresh(true);
    });
    const hide = setTimeout(() => setFresh(false), 6000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);
  const copied = fresh || state === "copied";

  return (
    <LightPage
      time="noon"
      above={above}
      actions={
        <>
          <button type="button" className={light.quiet} onClick={() => copy(location.origin + location.pathname)}>
            <Icon name={copied ? "check" : "link"} className="size-4" />
            <span aria-live="polite">
              {copied ? "Link copied" : state === "failed" ? "Copy failed" : "Copy link"}
            </span>
          </button>
          <Link href="/record" className={light.solid}>
            <span>
              Record<span className={light.wideOnly}> a video</span>
            </span>
          </Link>
        </>
      }
    >
      <main className={css.main}>
        <div className={css.title}>
          <h1 data-long={title.length > 44 || undefined}>{title}</h1>
          <div className={css.about}>
            {status && (
              <div className={css.status}>
                <StatusPill status={status} />
              </div>
            )}
            {sender && <Face {...sender} />}
            <div>
              {sender && <b>{sender.name}</b>}
              <LocalTime ms={createdAt} dateOnly />
            </div>
          </div>
        </div>
        <Room
          video={video}
          retake={retake}
          saved={saved}
          name={name}
          send={(comment) => commentOnLink(token, comment)}
          isClosed={isClosed}
        />
        {children}
      </main>
    </LightPage>
  );
}
