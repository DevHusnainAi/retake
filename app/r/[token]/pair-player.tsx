"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { Compare } from "@/app/light/compare";
import type { Side } from "@/lib/sync";
import type { Playable } from "@/lib/types";
import { useSideBySide } from "@/lib/use-side-by-side";
import { Failed, Floats, Start } from "./over-video";
import { PlayBar } from "./play-bar";
import type { PlayerRef } from "./player";
import { StepRow } from "./step-row";
import { useFull } from "./use-full";
import type { Placed } from "./watch";
import css from "./watch.module.css";

const NAME: Record<Side, string> = { before: "Before", after: "After" };
const WIDE = 16 / 9;
/** Shapes this close still lie on top of each other: a window is rarely the same to the pixel. */
const ALIKE = 0.03;

/** The video and its retake in step, with a line to drag across them. When they do not fit on top of each other, side by side. */
export function PairPlayer({
  ref,
  before,
  after,
  marks,
  burst,
  onNow,
}: {
  ref: React.Ref<PlayerRef>;
  before: Playable;
  after: Playable;
  marks: Placed[];
  /** As in Player. */
  burst: boolean;
  onNow(time: number): void;
}) {
  const player = useSideBySide({ before, after });
  const { segments, index, time, playing, ended, started, sound } = player;
  const box = useRef<HTMLElement>(null);
  // An iPhone shows one video in full screen, never two. There the player covers the page instead.
  const [covers, setCovers] = useState(false);
  const [isFull, toggleFull] = useFull(box, playing, () => setCovers(!covers), covers);
  /** Width by height, once a video has loaded. */
  const [shapes, setShapes] = useState<Partial<Record<Side, number>>>({});
  /** Its first picture is there. Until then the still stays, also after a press on play. */
  const [loaded, setLoaded] = useState<Partial<Record<Side, boolean>>>({});
  const shape = { before: shapes.before ?? WIDE, after: shapes.after ?? WIDE };
  const differ = shapes.before && shapes.after && Math.abs(shapes.before / shapes.after - 1) > ALIKE;
  const anyFailed = player.before.failed || player.after.failed;
  const failed = player.before.failed && player.after.failed;
  const apart = before.steps.length !== after.steps.length || differ || anyFailed;

  const { start, length } = segments[segments.length - 1];
  const duration = start + length;
  function seek(at: number) {
    const to = Math.max(0, Math.min(duration, at));
    player.seek(Math.max(0, segments.findLastIndex((segment) => segment.start <= to)), to);
  }

  const now = Math.floor(time * 4) / 4;
  useEffect(() => onNow(now), [onNow, now]);

  useImperativeHandle(ref, () => ({
    play: () => void (playing || player.toggle()),
    pause: () => void (playing && player.toggle()),
    seek,
    time: () => time,
  }));

  const picture = (side: Side, { still }: Playable) => (
    <>
      <video
        {...player.videoProps[side]}
        aria-label={NAME[side]}
        onLoadedMetadata={({ currentTarget: { videoWidth, videoHeight } }) => {
          if (videoWidth && videoHeight) setShapes((known) => ({ ...known, [side]: videoWidth / videoHeight }));
        }}
        onLoadedData={() => setLoaded((known) => ({ ...known, [side]: true }))}
      />
      {still && !(started && loaded[side]) && !player[side].failed && (
        // eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
        <img src={still} alt="" />
      )}
      {player[side].failed && <Failed onRetry={() => player.retry(side)} />}
    </>
  );

  /** Its name, and a press hears it. Only one of them is heard. */
  const tag = (side: Side) => (
    <button
      type="button"
      className={css.hear}
      data-waiting={player[side].waiting}
      aria-label={`Sound from ${NAME[side]}`}
      aria-pressed={sound === side}
      onClick={() => player.toggleSound(side)}
    >
      {NAME[side]}
      <Icon name={sound === side ? "sound" : "soundOff"} className="size-4" />
      <small aria-hidden="true">Waiting for {NAME[side === "before" ? "after" : "before"]}</small>
    </button>
  );

  return (
    <section ref={box} aria-label="Before and after" className={css.player} data-covers={covers || undefined}>
      <div className={css.screen}>
        <Compare
          className={css.frame}
          data-paused={(!started && !playing && !failed) || undefined}
          step={2}
          before={picture("before", before)}
          after={picture("after", after)}
          tags={{ before: tag("before"), after: tag("after") }}
          apart={apart && shape}
          onTap={player.toggle}
        >
          {/* Side by side it would cover their names. */}
          {!started && !playing && !apart && <Start duration={duration} onStart={player.toggle} />}
          <Floats marks={marks} time={time} on={playing || burst} />
        </Compare>
      </div>
      <PlayBar
        segments={segments}
        duration={duration}
        time={time}
        playing={playing}
        ended={ended}
        failed={failed}
        marks={marks}
        sound={sound !== null}
        full={isFull || covers}
        onToggle={player.toggle}
        onSeek={seek}
        onSpeed={player.setSpeed}
        onSound={() => player.toggleSound(sound ?? "after")}
        onFull={toggleFull}
      />
      <StepRow segments={segments} index={index} disabled={failed} onStep={player.seek} />
    </section>
  );
}
