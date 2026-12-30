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
  copy,
}: {
  segments: Segment[];
  /** Of the current segment. */
  index: number;
  seek(index: number): void;
  disabled: boolean;
  /** At the end of the heading row. */
  copy: React.ReactNode;
}) {
  const steps = segments.flatMap((segment, i) => (segment.step === null ? [] : [{ ...segment, i }]));
  if (steps.length === 0) return null;
  return (
    <section aria-labelledby="steps" onClick={releaseFocus} className="steps">
      <div className="flex flex-wrap items-center gap-x-2 px-2 pb-1">
        <h2 id="steps" className="font-semibold">
          Steps
        </h2>
        <span className="mono text-muted last:ml-auto">{steps.length}</span>
        {copy}
      </div>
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
