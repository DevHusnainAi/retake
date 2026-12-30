"use client";

import { useEffect, useRef, useState } from "react";
import { retryVideo, showVideo } from "./show-video";
import { pairSteps, SIDES, toShared, toVideo, type Segment, type Side } from "./sync";
import type { Playable } from "./types";
import { usePlayerKeys } from "./use-player-keys";

// Plays two videos in step. All of the player's behaviour is here; the look is
// in whichever component uses the hook.

/** Seconds one side may run ahead within a step before it waits. */
const LEVEL = 0.08;
/** A step counts as finished this early, so a waiting video never shows the next step's first
 * frame. The picture on screen can be a frame or two ahead of currentTime. */
const HOLD = 0.1;
/** A seek lands this far past its target, so rounding never shows the frame before it. */
const NUDGE = 0.001;

export type SideState = {
  /** Holds its frame until the other side gets there: it finished this step first, or the other fell behind. */
  waiting: boolean;
  failed: boolean;
};

type State = Record<Side, SideState> & {
  /** Index of the current segment. */
  index: number;
  /** Shared seconds. */
  time: number;
  playing: boolean;
  /** At the very end, so play starts over. */
  ended: boolean;
};

type Pair<T> = Record<Side, T>;

function createEngine(video: Pair<HTMLVideoElement>, segments: Segment[], emit: (s: State) => void) {
  let index = 0;
  let time = 0;
  let playing = false;
  let frame = 0;
  // Whether we last told each video to play, to notice when something else pauses it.
  const running: Pair<boolean> = { before: false, after: false };
  const other = (side: Side): Side => (side === "before" ? "after" : "before");

  /** Where a side stops to wait. The last step plays to its very end. */
  const holdAt = (side: Side) =>
    segments[index][side].end - (index < segments.length - 1 ? HOLD : 0);
  const failed = (side: Side) => video[side].error !== null;
  const shared = (side: Side) => toShared(segments[index], side, video[side].currentTime);
  // A failed video never holds the other one back.
  const done = (side: Side) =>
    failed(side) || video[side].ended || video[side].currentTime >= holdAt(side);
  const ahead = (side: Side) => {
    const lead = shared(side) - shared(other(side));
    // Once waiting, wait until level, not just until back under the limit.
    return !done(other(side)) && lead > (running[side] ? LEVEL : 0);
  };

  function pauseAll() {
    playing = false;
    for (const side of SIDES) {
      running[side] = false;
      video[side].pause();
    }
  }

  function tick() {
    cancelAnimationFrame(frame);
    const last = segments.length - 1;
    const seeking = SIDES.some((side) => !failed(side) && video[side].seeking);

    // Headphones, a phone call or the browser paused one side: pause both.
    if (SIDES.some((side) => running[side] && video[side].paused && !video[side].ended)) pauseAll();

    if (playing && !seeking) {
      while (index < last && done("before") && done("after")) index++;
      if (done("before") && done("after")) pauseAll();
    }

    const go = {
      before: playing && !seeking && !done("before") && !ahead("before"),
      after: playing && !seeking && !done("after") && !ahead("after"),
    };
    for (const side of SIDES) {
      if (go[side] && !running[side]) {
        video[side].play().catch((error: DOMException) => {
          // AbortError only means we paused again before it got going.
          if (error.name === "NotAllowedError") {
            pauseAll();
            tick();
          }
        });
      } else if (!go[side] && !video[side].paused) {
        video[side].pause();
      }
      running[side] = go[side];
    }

    const { start, length } = segments[index];
    const allDone = done("before") && done("after");
    time = allDone
      ? start + length
      : Math.max(...SIDES.filter((side) => !failed(side)).map(shared));

    const state = (side: Side): SideState => ({
      waiting:
        !failed(side) &&
        !done(other(side)) &&
        (done(side) || (playing && !seeking && !go[side])),
      failed: failed(side),
    });
    emit({
      index,
      time,
      playing,
      ended: index === last && allDone && SIDES.some((side) => !failed(side)),
      before: state("before"),
      after: state("after"),
    });
    if (playing || seeking) frame = requestAnimationFrame(tick);
  }

  function place(side: Side) {
    const { start } = segments[index][side];
    const target = Math.min(toVideo(segments[index], side, time), holdAt(side));
    video[side].currentTime = Math.max(start, target) + NUDGE;
  }

  function seek(toIndex: number, toTime = segments[toIndex].start) {
    index = toIndex;
    time = toTime;
    SIDES.forEach(place);
    tick();
  }

  function toggle() {
    if (playing) {
      pauseAll();
    } else {
      if (index === segments.length - 1 && done("before") && done("after")) seek(0);
      playing = true;
      // iPhone lets a video start later on its own only after a play during a tap.
      for (const side of SIDES) video[side].play().catch(() => {});
    }
    tick();
  }

  const listening = new AbortController();
  const { signal } = listening;
  for (const side of SIDES) {
    // Also draws a first frame on iPhone, which shows nothing before a seek.
    video[side].addEventListener("loadedmetadata", () => place(side), { signal });
    for (const event of ["seeked", "error", "pause"])
      video[side].addEventListener(event, tick, { signal });
  }
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) return;
      pauseAll();
      tick();
    },
    { signal },
  );

  return {
    toggle,
    play() {
      if (!playing) toggle();
    },
    seek,
    destroy() {
      listening.abort();
      cancelAnimationFrame(frame);
      SIDES.forEach((side) => video[side].pause());
    },
  };
}

/** Remount (with a key) to play another pair: the recordings are read once, so a page
 * refresh that brings new addresses for the same videos does not restart them.
 * With `rest` it plays by itself without sound, rests that many seconds on the last frame and starts
 * again, until someone takes over. Not for people who asked for less motion. */
export function useSideBySide(recordings: Pair<Playable>, rest?: number) {
  const [{ sources, segments }] = useState(() => ({
    sources: { before: recordings.before.video, after: recordings.after.video },
    segments: pairSteps(recordings.before, recordings.after),
  }));
  const beforeRef = useRef<HTMLVideoElement>(null);
  const afterRef = useRef<HTMLVideoElement>(null);
  const engine = useRef<ReturnType<typeof createEngine>>(null);
  const [sound, setSound] = useState<Side | null>(rest === undefined ? "after" : null);
  /** Until then each side can show its still. */
  const [started, setStarted] = useState(false);
  /** Someone went to this moment or paused there. Playing on lets go of it. */
  const [chosen, setChosen] = useState(false);
  const [repeating, setRepeating] = useState(rest !== undefined);
  const [state, setState] = useState<State>({
    index: 0,
    time: 0,
    playing: false,
    ended: false,
    before: { waiting: false, failed: false },
    after: { waiting: false, failed: false },
  });

  useEffect(() => {
    const video = { before: beforeRef.current!, after: afterRef.current! };
    const created = createEngine(video, segments, setState);
    const free = SIDES.map((side) => showVideo(video[side], sources[side]));
    engine.current = created;
    return () => {
      created.destroy();
      free.forEach((done) => done());
    };
  }, [sources, segments]);

  const { ended } = state;
  // Loading already seeks a hair past the first frame.
  if (!started && (state.index > 0 || state.time > 0.05)) setStarted(true);
  useEffect(() => {
    if (!repeating || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The engine pauses in a hidden tab, so coming back starts it again.
    const play = () => {
      if (!document.hidden) engine.current?.play();
    };
    const timer = setTimeout(play, ended ? rest! * 1000 : 0);
    document.addEventListener("visibilitychange", play);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", play);
    };
  }, [repeating, ended, rest]);

  const toggle = () => {
    setChosen(state.playing);
    setRepeating(false);
    engine.current?.toggle();
  };
  /** Jumps both sides to a segment, or to a shared time inside it. */
  const seek = (index: number, time?: number) => {
    if (!segments[index]) return;
    setRepeating(false);
    setStarted(true);
    setChosen(true);
    engine.current?.seek(index, time);
  };

  usePlayerKeys(toggle, (by) => seek(Math.max(0, state.index + by)));

  return {
    ...state,
    started,
    // Pressing "Fixed" goes to the end too, and that is not about a moment.
    chosen: chosen && !ended,
    segments,
    sound,
    /** Turns sound on for one side and off for the other, or off if it was on. */
    toggleSound: (side: Side) => setSound((on) => (on === side ? null : side)),
    toggle,
    seek,
    /** Loads a failed video again. */
    retry: (side: Side) =>
      retryVideo((side === "before" ? beforeRef : afterRef).current!, sources[side]),
    videoProps: {
      before: { ref: beforeRef, muted: sound !== "before", playsInline: true, preload: "auto" },
      after: { ref: afterRef, muted: sound !== "after", playsInline: true, preload: "auto" },
    } satisfies Pair<React.ComponentProps<"video">>,
  };
}
