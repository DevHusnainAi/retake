"use client";

import Link from "next/link";
import { SIDES, type Segment, type Side } from "@/lib/sync";
import { useSideBySide } from "@/lib/use-side-by-side";
import { Logo, StatusMark } from "../../marks";
import {
  lengthOf, NAME, played, PlayButton, releaseFocus, Screen, scrub, seconds, SoundButton,
  type LookProps, type Player,
} from "./look-parts";

// Direction B, "One track, two takes". Time runs down one tall track. Every step
// is a hollow bar and a solid bar, and the wait is the gap under the shorter one.

export function LookB({ before, after, title, fixed, result, history }: LookProps) {
  const player = useSideBySide({ before, after });
  const { segments, index } = player;
  const segment = segments[index];
  const steps = segments.filter((s) => s.step !== null).length;

  return (
    <div onClick={releaseFocus} className="px-4 pb-10 lg:px-8">
      <main className="b-page mx-auto">
        <div className="b-head">
          <div className="flex h-13 items-center justify-between lg:h-18">
            <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold">
              <Logo />
              Retake
            </Link>
            <p className="flex gap-2 font-medium">
              <StatusMark fixed={fixed} />
              {fixed ? "Fixed" : "Open"}
            </p>
          </div>
          <h1 className="truncate pb-2 text-lg font-medium lg:pt-2 lg:pb-0 lg:text-[2rem] lg:leading-tight lg:tracking-tight lg:text-balance lg:whitespace-normal">
            {title}
          </h1>
        </div>

        <div className="b-videos">
          {SIDES.map((side) => (
            <section key={side} aria-label={NAME[side]} className="b-take">
              <div className="flex items-center lg:flex-col lg:items-end">
                <Tag side={side} />
                <div className="ml-auto lg:-mr-3">
                  <SoundButton player={player} side={side} />
                </div>
              </div>
              <Screen
                player={player}
                side={side}
                className={`rounded-2xl border-2 ${side === "before" ? "border-ink" : "border-accent"}`}
                labelClassName={`inset-x-0 bottom-3 mx-auto w-fit rounded-full border-2 px-3.5 py-1 text-sm font-medium lg:bottom-4 lg:text-base ${
                  side === "before" ? "border-ink bg-panel" : "border-accent bg-accent text-panel"
                }`}
              />
            </section>
          ))}
        </div>

        <div className="b-controls flex flex-wrap items-center gap-x-4 gap-y-3">
          <PlayButton player={player} className="size-13 rounded-full bg-ink text-panel hover:bg-[#2f4350]" />
          <div className="min-w-0">
            <p className="truncate text-lg leading-snug font-medium">{segment.label}</p>
            {segment.step !== null && (
              <p className="text-sm text-muted">
                Step {segment.step + 1} of {steps}
              </p>
            )}
          </div>
          <StepNow player={player} />
        </div>

        <Track player={player} />
        <div className="b-result">{result}</div>
      </main>
      <div className="mt-12 max-w-2xl">{history}</div>
    </div>
  );
}

function Tag({ side }: { side: Side }) {
  return (
    <h2
      className={`rounded-full border-2 px-3 py-0.5 font-medium ${
        side === "before" ? "border-ink bg-panel" : "border-accent bg-accent text-panel"
      }`}
    >
      {NAME[side]}
    </h2>
  );
}

/** Phone only: the current step as two bars, because the tall track is further down. */
function StepNow({ player }: { player: Player }) {
  const { segments, index } = player;
  const segment = segments[index];
  return (
    <div aria-hidden="true" className="w-full space-y-1.5 lg:hidden">
      {SIDES.map((side) => {
        const share = segment.length ? (lengthOf(segment, side) / segment.length) * 100 : 100;
        return (
          <div key={side} className="flex h-3.5 items-center">
            <div
              className={`h-full overflow-hidden rounded-full border-2 ${
                side === "before" ? "border-ink bg-panel" : "border-accent bg-accent-tint"
              }`}
              style={{ width: `${share}%` }}
            >
              <div
                className={`h-full ${side === "before" ? "border-r-2 border-ink" : "bg-accent"}`}
                style={{ width: `${played(player, index, side) * 100}%` }}
              />
            </div>
            {share < 100 && <div className="ml-1.5 flex-1 border-t-2 border-dashed border-muted" />}
          </div>
        );
      })}
    </div>
  );
}

function Track({ player }: { player: Player }) {
  const { segments, index, time } = player;
  // Both columns size their rows the same way, so labels and bars line up.
  const row = (segment: Segment) => ({ flexGrow: segment.length * 1000 });
  return (
    <section aria-label="Steps" className="b-track">
      <div className="flex justify-end gap-3 pb-2 text-sm font-medium">
        <span className="w-20 text-center lg:w-26">Before</span>
        <span className="w-20 text-center lg:w-26 text-accent">After</span>
      </div>
      <div className="flex min-h-0 flex-1">
        <ol className="flex min-w-0 flex-1 flex-col gap-2">
          {segments.map((segment, i) => (
            <li key={i} className="min-h-9 basis-0" style={row(segment)}>
              <button
                type="button"
                aria-current={i === index ? "step" : undefined}
                onClick={() => player.seek(i)}
                className="flex size-full cursor-pointer items-start gap-3 pt-1.5 pr-4 text-left text-muted hover:text-ink aria-[current]:font-semibold aria-[current]:text-ink"
              >
                <span className="w-4 shrink-0 tabular-nums">{segment.step === null ? "" : segment.step + 1}</span>
                <span className="min-w-0 break-words">{segment.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <div {...scrub(player, "y")} className="flex cursor-pointer flex-col gap-2 select-none">
          {segments.map((segment, i) => (
            <div key={i} className="relative flex min-h-9 basis-0 gap-3" style={row(segment)}>
              {SIDES.map((side) => (
                <Bar key={side} segment={segment} side={side} fill={played(player, i, side)} />
              ))}
              {i === index && (
                <div
                  className="absolute -inset-x-2 z-1 -mt-px h-0.5 rounded-full bg-ink"
                  style={{ top: `${segment.length ? ((time - segment.start) / segment.length) * 100 : 0}%` }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Bar({ segment, side, fill }: { segment: Segment; side: Side; fill: number }) {
  const own = lengthOf(segment, side);
  const waits = segment.length - own;
  const text = <span className="block pt-1 text-center text-sm font-medium tabular-nums">{seconds(own)}</span>;
  return (
    <div className="flex w-20 flex-col lg:w-26">
      {own > 0 && (
        <div className="relative min-h-0 basis-0 overflow-hidden rounded-lg" style={{ flexGrow: own * 1000 }}>
          <div className={`absolute inset-0 rounded-lg ${side === "before" ? "border-2 border-line bg-panel text-muted" : "border-2 border-transparent bg-accent-tint text-accent"}`}>
            {text}
          </div>
          <div
            className={`absolute inset-0 rounded-lg border-2 ${side === "before" ? "border-ink bg-panel" : "border-accent bg-accent text-panel"}`}
            style={{ clipPath: `inset(0 0 ${100 - fill * 100}% 0)` }}
          >
            {text}
          </div>
        </div>
      )}
      {waits > 0 && (
        <div className="b-wait basis-0" style={{ flexGrow: waits * 1000 }}>
          <span>waits {seconds(waits)}</span>
        </div>
      )}
    </div>
  );
}
