"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { Portrait } from "@/app/light/frame";
import { formatTime } from "@/lib/steps";
import type { Segment } from "@/lib/sync";
import { AiName } from "./ai-name";
import { colored, groupMarks, REACTIONS, keysOf } from "./people";
import { Speed } from "./speed";
import type { Placed } from "./watch";
import css from "./watch.module.css";

/** Seconds, with an arrow key. */
export const SKIP = 5;

/** Under one video, and under two that play in step: play, the timeline with its comments, speed, sound and full screen. */
export function PlayBar({
  segments,
  duration,
  time,
  playing,
  ended,
  waiting = false,
  failed,
  marks,
  sound,
  full,
  line,
  onToggle,
  onSeek,
  onSpeed,
  onSound,
  onFull,
  note,
}: {
  segments: Segment[];
  duration: number;
  time: number;
  playing: boolean;
  ended: boolean;
  /** For more of the video to arrive. */
  waiting?: boolean;
  failed: boolean;
  marks: Placed[];
  sound: boolean;
  full: boolean;
  /** In place of the timeline. */
  line?: React.ReactNode;
  onToggle(): void;
  onSeek(time: number): void;
  onSpeed(speed: number): void;
  onSound(): void;
  onFull(): void;
  /** As in Player. */
  note?: React.ReactNode;
}) {
  const [hover, setHover] = useState<number | null>(null);
  /** The ones that were there at the start. A face that comes later lands on the timeline. */
  const [first] = useState(() => new Set(keysOf(marks)));
  const timeline = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  /** A mark and a little air, in seconds. */
  const keys = keysOf(marks);
  const groups = groupMarks(
    marks.map((mark, i) => ({ ...mark, key: keys[i] })),
    (30 / width) * duration,
  );
  const chapter = hover === null ? undefined : segments.findLast(({ start }) => start <= hover);
  const share = (at: number) => `${Math.min(100, (at / duration) * 100)}%`;

  useEffect(() => {
    if (!timeline.current) return;
    const watcher = new ResizeObserver(([{ contentRect }]) => setWidth(contentRect.width || 640));
    watcher.observe(timeline.current);
    return () => watcher.disconnect();
  }, []);

  return (
    <div className={css.controls}>
      <button
        type="button"
        className={css.play}
        data-waiting={(waiting && playing) || undefined}
        onClick={onToggle}
        disabled={failed}
        aria-label={playing ? "Pause" : ended ? "Play again" : "Play"}
      >
        <Icon name={playing ? "pause" : ended ? "again" : "play"} className="size-5" />
      </button>

      {line ?? (
        <div
          ref={timeline}
          className={css.timeline}
          onPointerMove={(event) => {
            const { left, width } = event.currentTarget.getBoundingClientRect();
            setHover(Math.max(0, Math.min(1, (event.clientX - left) / width)) * duration);
          }}
          onPointerLeave={() => setHover(null)}
        >
          <div className={css.marks}>
            {groups.map((group) => {
              // A comment says more than a reaction, so it is the one on top.
              const top = group.find((mark) => !REACTIONS.includes(mark.text)) ?? group[0];
              const isEmoji = REACTIONS.includes(top.text);
              const more = group.length - 1;
              const at = group[0].time;
              return (
                <button
                  key={top.key}
                  data-new={!first.has(top.key) || undefined}
                  type="button"
                  className={isEmoji ? css.emoji : css.mark}
                  style={{ ...colored(top.hue), left: share(at) }}
                  data-past={at <= time || undefined}
                  data-edge={at / duration < 0.2 ? "left" : at / duration > 0.8 ? "right" : undefined}
                  aria-label={`${top.agent ? `AI, through ${top.agent}` : top.name} at ${formatTime(at)}: ${top.text}${more ? `, and ${more} more` : ""}`}
                  onClick={() => onSeek(at)}
                >
                  {isEmoji ? top.text : <Portrait name={top.name} photo={top.photo} agent={top.agent} />}
                  {more > 0 && <small>{group.length}</small>}
                  <span className={css.peek}>
                    <b>{top.agent ? <AiName name={top.agent} /> : top.name}</b>
                    <span>{top.text}</span>
                    {more > 0 && <i>and {more} more here</i>}
                  </span>
                </button>
              );
            })}
          </div>
          <div className={css.track} aria-hidden="true">
            {segments.map(({ step, start, length }) => (
              <span key={step} style={{ flexGrow: length }}>
                <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, (time - start) / (length || 1)))})` }} />
              </span>
            ))}
          </div>
          <input
            type="range"
            aria-label="Place in the video"
            aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
            min={0}
            max={duration}
            step="any"
            value={Math.min(time, duration)}
            disabled={failed}
            onChange={(event) => onSeek(event.target.valueAsNumber)}
            onKeyDown={(event) => {
              if (event.key === " ") onToggle();
              else if (event.key === "ArrowLeft") onSeek(time - SKIP);
              else if (event.key === "ArrowRight") onSeek(time + SKIP);
              else return;
              event.preventDefault();
            }}
          />
          <span className={css.head} style={{ left: share(time) }} aria-hidden="true" />
          {hover !== null && (
            <span className={css.tip} style={{ left: share(hover) }} aria-hidden="true">
              {chapter && chapter.step !== null && <b>{chapter.label}</b>} {formatTime(hover)}
            </span>
          )}
        </div>
      )}

      <p className={css.clock}>
        {formatTime(time)} <span>{formatTime(duration)}</span>
      </p>
      <div className={css.tools}>
        <Speed onSpeed={onSpeed} />
        <button type="button" aria-label="Sound" aria-pressed={sound} onClick={onSound}>
          <Icon name={sound ? "sound" : "soundOff"} />
        </button>
        <button type="button" aria-label="Full screen" aria-pressed={full} onClick={onFull}>
          <Icon name={full ? "leaveFullScreen" : "fullScreen"} />
        </button>
      </div>
      {note && <div className={css.barNote}>{note}</div>}
    </div>
  );
}
