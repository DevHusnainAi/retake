"use client";

import { SIDES, type Segment, type Side } from "@/lib/sync";
import type { Recording } from "@/lib/types";
import { useSideBySide } from "@/lib/use-side-by-side";

// Only the look. What the player does is in lib/use-side-by-side.ts.
// Before is a hollow outline, after is a solid accent fill.

type Player = ReturnType<typeof useSideBySide>;

const NAME = { before: "Before", after: "After" };
const seconds = (t: number) => `${t.toFixed(1)} s`;
const lengthOf = (segment: Segment, side: Side) => segment[side].end - segment[side].start;

export function SideBySide(props: {
  before: Recording;
  after: Recording;
  /** Shown beside the step list. */
  children: React.ReactNode;
}) {
  const player = useSideBySide(props);
  return (
    <div
      onClick={(event) => {
        // After a mouse click, give the space key back to play and pause.
        if (event.detail > 0) (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      <div className="mb-1 grid gap-x-6 gap-y-2 md:grid-cols-2">
        {SIDES.map((side) => (
          <Panel key={side} side={side} player={player} />
        ))}
      </div>
      <Controls player={player} />
      <div className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <StepList player={player} />
        <div>{props.children}</div>
      </div>
    </div>
  );
}

function Panel({ side, player }: { side: Side; player: Player }) {
  const { waiting, failed } = player[side];
  const on = player.sound === side;
  return (
    <section aria-label={NAME[side]} data-waiting={waiting}>
      <div className="flex h-11 items-center gap-3">
        <h2
          className={`rounded-md border-2 px-2.5 py-0.5 text-sm font-semibold ${
            side === "before" ? "border-ink" : "border-accent bg-accent text-panel"
          }`}
        >
          {NAME[side]}
        </h2>
        <button
          type="button"
          aria-pressed={on}
          aria-label={`Sound from ${NAME[side]}`}
          onClick={() => player.toggleSound(side)}
          className={`-mr-2.5 ml-auto flex size-11 cursor-pointer items-center justify-center rounded-lg ${
            on ? "" : "text-muted"
          }`}
        >
          <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2" aria-hidden="true">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" className="fill-current" strokeLinejoin="round" />
            {on ? (
              <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" strokeLinecap="round" />
            ) : (
              <path d="m16 9.5 5 5m0-5-5 5" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>
      <div
        className={`relative aspect-video max-h-[32svh] w-full overflow-hidden rounded-xl bg-panel ring-2 md:max-h-none ${
          side === "before" ? "ring-ink" : "ring-accent"
        }`}
      >
        <video
          {...player.videoProps[side]}
          className={`size-full object-contain transition-opacity duration-200 ${
            waiting ? "opacity-50 delay-150" : ""
          }`}
        />
        {/* The delay keeps very short waits from flashing. */}
        <p
          aria-hidden={!waiting}
          className={`absolute inset-x-0 bottom-3 mx-auto flex w-fit items-center gap-2 rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium text-panel transition-opacity duration-200 ${
            waiting ? "opacity-100 delay-150" : "opacity-0"
          }`}
        >
          Waiting for {NAME[side === "before" ? "after" : "before"]}
        </p>
        {failed && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-panel p-4 text-center"
          >
            <p className="font-medium">This video did not load</p>
            <button type="button" className="btn btn-secondary" onClick={() => player.retry(side)}>
              Try again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function Controls({ player }: { player: Player }) {
  const { segments, index, playing, ended } = player;
  const segment = segments[index];
  const steps = segments.filter((s) => s.step !== null).length;
  const action = playing ? "Pause" : ended ? "Play again" : "Play";
  return (
    <div className="sticky bottom-0 z-10 -mx-5 bg-background px-5 pt-3 pb-3 md:static md:pt-5">
      <div className="mb-3 flex items-center gap-4">
        <button
          type="button"
          aria-label={action}
          onClick={player.toggle}
          disabled={player.before.failed && player.after.failed}
          className="btn btn-primary size-12 shrink-0 rounded-full p-0"
        >
          <svg viewBox="0 0 24 24" className="size-6 fill-current" aria-hidden="true">
            {playing ? (
              <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
            ) : ended ? (
              <path
                d="M5 12a7 7 0 1 0 2.2-5.1M7 3v4.2h4.2"
                className="fill-none stroke-current stroke-2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <path d="M8 5v14l11-7z" />
            )}
          </svg>
        </button>
        <div className="min-w-0">
          <p className="truncate text-lg leading-tight font-semibold">{segment.label}</p>
          {segment.step !== null && (
            <p className="text-sm text-muted">
              Step {segment.step + 1} of {steps}
            </p>
          )}
        </div>
      </div>
      <Timeline player={player} />
    </div>
  );
}

/** For the mouse and touch. The step list does the same for keyboards and screen readers. */
function Timeline({ player }: { player: Player }) {
  const { segments, index, time } = player;

  function jump(event: React.PointerEvent<HTMLDivElement>) {
    const parts = [...event.currentTarget.children].map((part) => part.getBoundingClientRect());
    const at = Math.max(0, parts.findLastIndex((part) => part.left <= event.clientX));
    const share = (event.clientX - parts[at].left) / parts[at].width;
    const { start, length } = segments[at];
    player.seek(at, start + Math.min(1, Math.max(0, share)) * length);
  }

  return (
    <div
      aria-hidden="true"
      data-timeline
      className="flex cursor-pointer touch-pan-y gap-1.5 select-none"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        jump(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) jump(event);
      }}
    >
      {segments.map((segment, i) => (
        <div
          key={i}
          className="relative min-w-3 basis-0 space-y-1 py-1"
          style={{ flexGrow: segment.length * 1000 }}
        >
          {SIDES.map((side) => (
            <Bar key={side} segment={segment} side={side} />
          ))}
          {i === index && (
            <div
              className="absolute -inset-y-0.5 -ml-0.5 w-1 rounded-full bg-ink ring-2 ring-background"
              style={{ left: `${segment.length ? ((time - segment.start) / segment.length) * 100 : 0}%` }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// flex-grow is times 1000 because values that add up to less than 1 do not fill the row.
/** How long one side took, then a dashed line for as long as it waits. */
function Bar({ segment, side }: { segment: Segment; side: Side }) {
  const own = lengthOf(segment, side);
  const waits = segment.length - own;
  return (
    <div className="flex h-6 items-center text-xs font-medium tabular-nums">
      <div
        style={{ flexGrow: own * 1000 }}
        className={`@container h-full basis-0 overflow-hidden rounded-md ${
          own === 0
            ? ""
            : side === "before"
              ? "border-2 border-ink bg-panel leading-5"
              : "bg-accent leading-6 text-panel"
        }`}
      >
        <span className="hidden px-1.5 whitespace-nowrap @min-[2.25rem]:inline">{seconds(own)}</span>
      </div>
      {waits > 0 && (
        <div
          style={{ flexGrow: waits * 1000 }}
          className="@container flex basis-0 items-center overflow-hidden text-muted"
        >
          <span className="hidden pl-2 whitespace-nowrap @min-[5.5rem]:inline">
            waits {seconds(waits)}
          </span>
          <span className="mx-1 flex-1 border-t-2 border-dashed border-muted/50" />
        </div>
      )}
    </div>
  );
}

function StepList({ player }: { player: Player }) {
  const { segments, index } = player;
  return (
    <section aria-label="Steps" className="-mx-3">
      <div className="flex gap-3 px-3 pb-2 text-sm font-semibold">
        <h2 className="mr-auto text-base">Steps</h2>
        <span className="w-14 text-right">Before</span>
        <span className="w-14 text-right text-accent">After</span>
      </div>
      <ol>
        {segments.map((segment, i) => (
          <li key={i}>
            <button
              type="button"
              aria-current={i === index ? "step" : undefined}
              onClick={() => player.seek(i)}
              className="flex min-h-11 w-full cursor-pointer items-baseline gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-panel aria-[current]:bg-panel aria-[current]:font-semibold"
            >
              <span className="w-5 shrink-0 text-muted tabular-nums">
                {segment.step === null ? "" : segment.step + 1}
              </span>
              <span className="mr-auto min-w-0 break-words">{segment.label}</span>
              {SIDES.map((side) => (
                <span
                  key={side}
                  className={`w-14 shrink-0 text-right text-sm font-medium tabular-nums ${
                    side === "after" ? "text-accent" : ""
                  }`}
                >
                  {seconds(lengthOf(segment, side))}
                </span>
              ))}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
