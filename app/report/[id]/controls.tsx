import { PlayButton } from "@/app/play-button";
import type { Segment } from "@/lib/sync";

// Under a video: the same for two of them side by side and for the bug on its own.

export const share = (part: number, whole: number) =>
  whole ? Math.min(1, Math.max(0, part / whole)) : 1;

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
}: Position & { playing: boolean; ended: boolean; toggle(): void; disabled: boolean }) {
  const segment = segments[index];
  const steps = segments.filter((s) => s.step !== null).length;
  return (
    <div className="flex items-center gap-3.5 md:gap-5">
      <PlayButton
        playing={playing}
        ended={ended}
        onClick={toggle}
        disabled={disabled}
        className="lg:size-18 lg:rounded-3xl"
      />
      <div className="min-w-0">
        <p
          title={segment.label}
          className="line-clamp-3 leading-tight font-bold text-pretty wrap-anywhere md:text-xl lg:text-2xl"
        >
          {segment.label}
        </p>
        <p className="mt-0.5 text-sm text-muted md:mt-1 lg:text-base">
          {segment.step === null
            ? `${steps} ${steps === 1 ? "step" : "steps"}`
            : `Step ${segment.step + 1} of ${steps}`}
        </p>
      </div>
    </div>
  );
}

export function SoundButton({
  on,
  label,
  className,
  onClick,
}: {
  on: boolean;
  label: string;
  className: string;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl ${on ? "" : "text-muted"} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-5.5 fill-none stroke-current stroke-2" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" className="fill-current" strokeLinejoin="round" />
        <path
          d={on ? "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" : "m16 9.5 5 5m0-5-5 5"}
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

// Many steps need the room between them for themselves.
export const gaps = ({ length }: Segment[]) =>
  `flex ${length > 20 ? "gap-0.5" : length > 9 ? "gap-1 md:gap-1.5" : "gap-1.5 md:gap-2"}`;

export const barWidth = ({ step }: Segment) =>
  step === null ? "w-4 flex-none md:w-6" : "min-w-0 flex-1";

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
      className={`${gaps(segments)} cursor-pointer touch-pan-y py-1.5 select-none`}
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
            className={`h-3.5 overflow-hidden rounded-full border-2 md:h-4 ${barWidth(segment)} ${
              done > 0 ? "border-accent" : "border-ink"
            }`}
          >
            <div className="h-full bg-accent" style={{ width: `${done * 100}%` }} />
          </div>
        );
      })}
    </div>
  );
}
