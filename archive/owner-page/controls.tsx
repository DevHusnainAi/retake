import { Icon } from "@/app/icons";
import { PlayButton } from "@/app/play-button";
import { formatTime } from "@/lib/steps";
import type { Segment, Side } from "@/lib/sync";

// Under a video: the same for two of them side by side and for the bug on its own.

export const share = (part: number, whole: number) =>
  whole ? Math.min(1, Math.max(0, part / whole)) : 1;

/** How long one side takes for a step. */
export const lengthOf = (segment: Segment, side: Side) => segment[side].end - segment[side].start;

type Position = {
  segments: Segment[];
  /** The current segment. */
  index: number;
};

/** After a mouse click, gives the space key back to play and pause. */
export function releaseFocus(event: React.MouseEvent) {
  if (event.detail > 0) (document.activeElement as HTMLElement | null)?.blur();
}

/** The play button and where it is: the name of the step and its place in the list. */
export function Controls({
  segments,
  index,
  playing,
  ended,
  toggle,
  disabled,
  children,
}: Position & {
  playing: boolean;
  ended: boolean;
  toggle(): void;
  disabled: boolean;
  /** Before the name. */
  children?: React.ReactNode;
}) {
  const segment = segments[index];
  const steps = segments.filter((s) => s.step !== null).length;
  return (
    <>
      <PlayButton playing={playing} ended={ended} onClick={toggle} disabled={disabled} />
      {/* One width and room for two lines, so nothing moves from step to step. */}
      <div className="flex min-w-0 items-center gap-3 max-lg:flex-1 lg:w-48">
        {children}
        <p
          title={segment.label}
          className="line-clamp-2 leading-tight font-semibold wrap-anywhere"
        >
          {segment.label}
        </p>
        <p className="sr-only">
          {segment.step === null
            ? `${steps} ${steps === 1 ? "step" : "steps"}`
            : `Step ${segment.step + 1} of ${steps}`}
        </p>
      </div>
    </>
  );
}

/** Where it is, and how long all steps take. */
export function Clock({ segments, time }: { segments: Segment[]; time: number }) {
  const { start, length } = segments[segments.length - 1];
  return (
    <p className="shrink-0 whitespace-nowrap text-muted mono">
      {formatTime(time, true)} / {formatTime(start + length, true)}
    </p>
  );
}

export function SoundButton({
  on,
  label,
  onClick,
}: {
  on: boolean;
  label: string;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className="tap flex size-tap shrink-0 items-center justify-center rounded-xl"
    >
      <Icon name={on ? "sound" : "soundOff"} />
    </button>
  );
}

/** Covers the place of a video. */
export function VideoFailed({ onRetry }: { onRetry(): void }) {
  return (
    <div
      role="alert"
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-soft p-4 text-center"
    >
      <p className="text-lg font-bold">This video did not load</p>
      <button type="button" className="btn btn-secondary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

// Many steps need the room between them for themselves.
export const gaps = ({ length }: Segment[]) =>
  `flex ${length > 20 ? "gap-0.5" : length > 9 ? "gap-1 md:gap-1.5" : "gap-1.5 md:gap-2"}`;

/** What comes before the first step is short. In a video without steps it is everything. */
export const barWidth = ({ step }: Segment) =>
  step === null ? "w-4 flex-none only:flex-1 md:w-6" : "min-w-0 flex-1";

/** One bar for each step, to press or drag along with a mouse or a finger.
 * Buttons elsewhere do the same for keyboards and screen readers. */
export function Bars({
  segments,
  index,
  time,
  seek,
  hover,
}: Position & {
  time: number;
  seek(index: number, time: number): void;
  hover?(i: number): React.ComponentProps<"div">;
}) {
  function jump(event: React.PointerEvent<HTMLDivElement>) {
    const parts = [...event.currentTarget.children].map((part) => part.getBoundingClientRect());
    const at = Math.max(0, parts.findLastIndex((part) => part.left <= event.clientX));
    const { start, length } = segments[at];
    seek(at, start + share(event.clientX - parts[at].left, parts[at].width) * length);
  }

  return (
    <div
      aria-hidden="true"
      data-timeline
      className={`${gaps(segments)} cursor-pointer touch-pan-y select-none`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        jump(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) jump(event);
      }}
    >
      {segments.map((segment, i) => {
        const done = i === index ? share(time - segment.start, segment.length) : i < index ? 1 : 0;
        return (
          <div
            key={i}
            {...hover?.(i)}
            className={barWidth(segment)}
          >
            <div className="track">
              <div className="h-full rounded-full bg-accent" style={{ width: `${done * 100}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
