import { Numeral } from "@/app/marks";
import type { Session } from "@/lib/recorder";
import { formatTime, LIMIT } from "@/lib/steps";
import type { Phase } from "./use-recorder";

/** Each number starts grey and is filled when its second is over. */
export const Count = ({ left }: { left: number }) => (
  <span className="block text-[clamp(4rem,16vw,8rem)] leading-none">
    <Numeral key={left} number={left} from={0} className="[animation-duration:1s] [animation-timing-function:linear]" />
  </span>
);

export type LiveProps = {
  phase: Extract<Phase, { name: "recording" }>;
  /** Null when every step has been marked. */
  markLabel: string | null;
  /** "Microphone on, camera off" */
  inputs: string;
  session: React.RefObject<Session | null>;
  onStop(): void;
};

export const Dot = ({ paused }: { paused: boolean }) => (
  <span aria-hidden="true" className={`size-3 shrink-0 rounded-full border-2 border-ink ${paused ? "" : "bg-ink"}`} />
);

const WARN_AT = 30;

/** The time that is left, once that matters. */
export function LiveStatus({ phase, inputs }: Pick<LiveProps, "phase" | "inputs">) {
  const left = LIMIT - phase.elapsed;
  return <p role="status">{left <= WARN_AT ? `${Math.ceil(left)} seconds left` : inputs}</p>;
}

export function LiveButtons({ phase, markLabel, session, onStop }: Omit<LiveProps, "inputs">) {
  const hasSteps = markLabel !== null || phase.draft.steps.length > 0;
  return (
    <>
      {/* Nothing to mark in the retake of a video without steps. */}
      {hasSteps && (
        <button
          type="button"
          className="btn btn-secondary max-w-64 min-w-0"
          disabled={markLabel === null}
          onClick={() => session.current?.mark()}
        >
          <span className="truncate">{markLabel ?? "All steps marked"}</span>
        </button>
      )}
      <button type="button" className="btn btn-secondary" onClick={() => session.current?.togglePause()}>
        {phase.paused ? "Resume" : "Pause"}
      </button>
      <button type="button" className="btn btn-primary" onClick={onStop}>
        <span aria-hidden="true" className="size-3 rounded-[2px] bg-current" />
        Stop
      </button>
    </>
  );
}

/** The floating window: the same as the bar, for a small space. */
export function LiveWindow(live: LiveProps) {
  const { phase } = live;
  return (
    <>
      <p role="status" className="flex items-center gap-2.5 font-semibold">
        <Dot paused={phase.paused} />
        {phase.paused ? "Paused" : "Recording"}
      </p>
      <p role="timer" className="text-6xl leading-none font-bold tabular-nums">
        {formatTime(phase.elapsed)}
      </p>
      <div className="text-muted">
        <LiveStatus {...live} />
      </div>
      <div className="mt-1 flex max-w-full flex-wrap justify-center gap-2">
        <LiveButtons {...live} />
      </div>
    </>
  );
}
