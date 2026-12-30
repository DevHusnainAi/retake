import { Numeral } from "@/app/marks";
import type { RecorderState, Session } from "@/lib/recorder";
import { formatTime, LIMIT } from "@/lib/steps";

/** Each number starts grey and is filled when its second is over. */
export const Count = ({ left }: { left: number }) => (
  <span className="block text-[8rem] md:text-[13rem]">
    <Numeral key={left} number={left} from={0} className="[animation-duration:1s] [animation-timing-function:linear]" />
  </span>
);

const WARN_AT = 30;

export function Live({
  phase,
  markLabel,
  canMark,
  sound,
  picture,
  session,
  onStop,
}: {
  phase: RecorderState;
  markLabel: string;
  canMark: boolean;
  sound: string;
  picture: string;
  session: React.RefObject<Session | null>;
  onStop(): void;
}) {
  const left = LIMIT - phase.elapsed;
  return (
    <>
      <div>
        <p role="status" className="flex items-center justify-center gap-2.5 text-lg font-bold">
          <span
            aria-hidden="true"
            className={`size-3.5 rounded-full border-3 border-ink ${phase.paused ? "" : "bg-ink"}`}
          />
          {phase.paused ? "Paused" : "Recording"}
        </p>
        <p role="timer" className="mt-2 text-6xl leading-none font-bold tabular-nums md:mt-3 md:text-[9rem]">
          {formatTime(phase.elapsed)}
        </p>
        <p role="status" className="mt-2 min-h-6 text-muted md:mt-3">
          {left <= WARN_AT ? `${Math.ceil(left)} seconds left` : `${sound}, ${picture}`}
        </p>
      </div>
      <div className="flex max-w-full flex-wrap justify-center gap-2 max-md:[&>*]:min-h-12 max-md:[&>*]:px-4 max-md:[&>*]:text-base md:gap-3">
        <button type="button" className="btn btn-primary btn-big px-8" onClick={onStop}>
          <span aria-hidden="true" className="size-3.5 rounded-xs bg-current" />
          Stop
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-big max-w-xs"
          disabled={!canMark}
          onClick={() => session.current?.mark()}
        >
          <span className="truncate">{canMark ? markLabel : "All steps marked"}</span>
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-big"
          onClick={() => session.current?.togglePause()}
        >
          {phase.paused ? "Resume" : "Pause"}
        </button>
      </div>
    </>
  );
}
