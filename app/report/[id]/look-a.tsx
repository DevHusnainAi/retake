"use client";

import Link from "next/link";
import { SIDES, type Side } from "@/lib/sync";
import { useSideBySide } from "@/lib/use-side-by-side";
import { Logo, StatusMark } from "../../marks";
import {
  lengthOf, NAME, played, PlayButton, releaseFocus, Screen, scrub, seconds, SoundButton,
  type LookProps, type Player,
} from "./look-parts";

// Direction A, "The number fills in". The step number is a hollow outline that
// turns solid as After plays through the step.

export function LookA({ before, after, title, fixed, result, history }: LookProps) {
  const player = useSideBySide({ before, after });
  const { segments, index } = player;
  const segment = segments[index];
  const steps = segments.filter((s) => s.step !== null).length;

  return (
    <div onClick={releaseFocus} className="px-4 pb-10 md:px-6">
      <header className="flex flex-wrap items-center gap-x-8 md:h-16 md:flex-nowrap">
        <Link href="/" className="a-wide flex h-12 items-center gap-2.5 text-lg font-extrabold">
          <Logo />
          Retake
        </Link>
        <h1 className="order-last w-full truncate pb-1 text-base font-semibold md:order-none md:w-auto md:pb-0 md:text-lg">
          {title}
        </h1>
        <p className="a-wide ml-auto flex gap-2.5 text-lg font-extrabold">
          <StatusMark fixed={fixed} />
          {fixed ? "Fixed" : "Open"}
        </p>
      </header>

      <main className="a-spread mx-auto">
        <Side side="before" player={player} />
        <BigNumber player={player} />
        <Side side="after" player={player} />

        <div className="a-controls">
          <div className="flex items-center gap-4 md:gap-5">
            <PlayButton
              player={player}
              className="size-14 rounded-2xl bg-ink text-panel hover:bg-[#443a37] md:size-18 md:rounded-3xl"
            />
            <div className="min-w-0">
              <p className="a-wide text-lg leading-tight font-extrabold text-balance md:text-[1.75rem]">
                {segment.label}
              </p>
              {segment.step !== null && (
                <p className="mt-0.5 text-sm text-muted md:mt-1.5 md:text-base">
                  Step {segment.step + 1} of {steps}
                </p>
              )}
            </div>
          </div>
        </div>

        <Strip player={player} />
        <div className="a-result">{result}</div>
      </main>
      <div className="mx-auto mt-12 max-w-2xl">{history}</div>
    </div>
  );
}

function Side({ side, player }: { side: Side; player: Player }) {
  const { segments, index } = player;
  return (
    <section aria-label={NAME[side]} className={`a-${side}`}>
      <div className="flex h-10 items-center gap-3 md:h-15">
        <h2 className={`a-wide a-word text-[1.65rem] md:text-[2.6rem] ${side === "before" ? "a-hollow" : "a-solid"}`}>
          {NAME[side]}
        </h2>
        <p className="ml-auto font-semibold tabular-nums md:invisible">
          {seconds(lengthOf(segments[index], side))}
        </p>
        <SoundButton player={player} side={side} />
      </div>
      <Screen
        player={player}
        side={side}
        className="a-screen"
        labelClassName={`a-wide inset-x-0 bottom-3 mx-auto w-fit rounded-xl border-3 px-3 py-1 text-xs font-extrabold md:bottom-4 md:px-4 md:py-1.5 md:text-base ${
          side === "before" ? "border-ink bg-panel" : "border-accent bg-accent text-panel"
        }`}
      />
    </section>
  );
}

function BigNumber({ player }: { player: Player }) {
  const { segments, index } = player;
  // Before the first step the number is already there, still hollow.
  const step = segments[index].step;
  const number = (step ?? 0) + 1;
  return (
    <div aria-hidden="true" className="a-number">
      <Numeral number={number} fill={step === null ? 0 : played(player, index, "after")} />
    </div>
  );
}

function Numeral({ number, fill }: { number: number; fill: number }) {
  return (
    <span className="a-word relative inline-block">
      <span className="a-hollow">{number}</span>
      <span className="a-solid absolute inset-0" style={{ clipPath: `inset(-10% ${100 - fill * 110}% -10% -10%)` }}>
        {number}
      </span>
    </span>
  );
}

function Strip({ player }: { player: Player }) {
  const { segments, index } = player;
  return (
    <section aria-label="Steps" className="a-strip">
      <div {...scrub(player, "x")} className="flex cursor-pointer touch-pan-y gap-2 py-2 select-none">
        {segments.map((segment, i) => (
          <div
            key={i}
            className={`h-3.5 min-w-3 overflow-hidden rounded-full border-2 md:h-4 ${segment.step === null ? "a-start" : "flex-1"} ${
              played(player, i, "after") > 0 ? "border-accent" : "border-ink"
            }`}
          >
            <div className="h-full bg-accent" style={{ width: `${played(player, i, "after") * 100}%` }} />
          </div>
        ))}
      </div>
      <ol className="flex gap-2">
        {segments.map((segment, i) => (
          <li key={i} className={`min-w-0 ${segment.step === null ? "a-start" : "flex-1"}`}>
            <button
              type="button"
              aria-current={i === index ? "step" : undefined}
              onClick={() => player.seek(i)}
              className="group min-h-11 w-full cursor-pointer text-left"
            >
              <span className="flex items-baseline gap-2">
                {segment.step !== null && (
                  <span className="a-wide text-lg font-extrabold">{segment.step + 1}</span>
                )}
                <span className="hidden truncate group-hover:underline group-aria-[current]:font-bold md:block">
                  {segment.label}
                </span>
              </span>
              {segment.step !== null && (
                <span className="mt-1 hidden gap-4 text-sm tabular-nums md:flex">
                  {SIDES.map((side) => (
                    <span key={side} className={side === "after" ? "font-semibold text-accent" : "text-muted"}>
                      {NAME[side]} {seconds(lengthOf(segment, side))}
                    </span>
                  ))}
                </span>
              )}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
