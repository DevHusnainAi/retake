import { cutLimits, moveEnd, type Cut, type Side } from "@/lib/cut";
import { formatTime } from "@/lib/steps";
import type { DraftStep } from "@/lib/types";
import css from "./cut.module.css";

/** Seconds, with an arrow key. */
const STEPS: Record<string, number> = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -1, PageUp: 1 };
/** The last picture that stays is a little before the end. */
const LAST = 0.05;

/** The timeline of a recording, with a handle at each end to cut it. What is pressed between them is a place in the video. */
export function CutLine({
  cut,
  steps,
  duration,
  time,
  disabled,
  onSeek,
  onCut,
}: {
  cut: Cut;
  steps: DraftStep[];
  /** Of the whole recording. */
  duration: number;
  time: number;
  disabled: boolean;
  onSeek(time: number): void;
  onCut(cut: Cut): void;
}) {
  const limits = cutLimits(cut, steps, duration);
  const share = (at: number) => `${(at / duration) * 100}%`;
  const go = (at: number) => onSeek(Math.max(cut.from, Math.min(cut.to, at)));

  /** The picture shows where the cut is. */
  function move(side: Side, at: number) {
    const next = moveEnd(cut, side, at, steps, duration);
    onCut(next);
    onSeek(side === "from" ? next.from : Math.max(next.from, next.to - LAST));
  }

  const handle = (side: Side, label: string) => (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={formatTime(cut[side], true)}
      className={css.handle}
      data-side={side}
      min={0}
      max={duration}
      step="any"
      value={cut[side]}
      disabled={disabled}
      onChange={(event) => move(side, event.target.valueAsNumber)}
      onKeyDown={(event) => {
        const by = STEPS[event.key];
        if (by) move(side, cut[side] + by);
        else if (event.key === "Home") move(side, side === "from" ? 0 : limits.to);
        else if (event.key === "End") move(side, side === "from" ? limits.from : duration);
        else return;
        event.preventDefault();
      }}
    />
  );

  return (
    <div className={css.line}>
      <div className={css.kept} style={{ left: share(cut.from), right: share(duration - cut.to) }} aria-hidden="true" />
      <input
        type="range"
        aria-label="Place in the video"
        aria-valuetext={`${formatTime(time - cut.from)} of ${formatTime(cut.to - cut.from)}`}
        className={css.place}
        min={0}
        max={duration}
        step="any"
        value={Math.min(time, duration)}
        onChange={(event) => go(event.target.valueAsNumber)}
        onKeyDown={(event) => {
          const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (!by) return;
          go(time + by);
          event.preventDefault();
        }}
      />
      <span className={css.head} style={{ left: share(Math.max(cut.from, Math.min(cut.to, time))) }} aria-hidden="true" />
      {handle("from", "Start of the video")}
      {handle("to", "End of the video")}
    </div>
  );
}
