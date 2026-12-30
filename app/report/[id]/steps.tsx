import { StepMark } from "@/app/marks";
import { formatTime } from "@/lib/steps";
import type { Segment } from "@/lib/sync";
import { releaseFocus } from "./controls";

/** The steps with their times in the player. Press one to go there. */
export function Steps({
  segments,
  index,
  seek,
  disabled,
}: {
  segments: Segment[];
  /** Of the current segment. */
  index: number;
  seek(index: number): void;
  disabled: boolean;
}) {
  const steps = segments.flatMap((segment, i) => (segment.step === null ? [] : [{ ...segment, i }]));
  if (steps.length === 0) return null;
  return (
    <section aria-labelledby="steps" onClick={releaseFocus} className="steps">
      <h2 id="steps" className="flex items-center justify-between px-2 pb-1 font-semibold">
        Steps <span className="mono text-muted">{steps.length}</span>
      </h2>
      <ol>
        {steps.map(({ i, step, label, start }) => (
          <li key={i}>
            <button
              type="button"
              disabled={disabled}
              aria-current={i === index ? "step" : undefined}
              onClick={() => {
                seek(i);
                scrollTo(0, 0);
              }}
              className="tap flex min-h-tap w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left aria-[current]:bg-raised aria-[current]:font-semibold"
            >
              <StepMark number={step! + 1} reached={i <= index} />
              <span className="min-w-0 wrap-anywhere">{label}</span>
              <span className="mono ml-auto text-muted">{formatTime(start)}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
