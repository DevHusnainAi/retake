import { StepMark } from "@/app/marks";
import { formatTime, stepName } from "@/lib/steps";
import type { DraftStep } from "@/lib/types";

/** Where the recording is, with the number of each step above its moment. */
export function Timeline({
  steps,
  selected,
  time,
  duration,
  disabled,
  onGoTo,
  onSeek,
}: {
  steps: DraftStep[];
  selected: string | null;
  time: number;
  duration: number;
  disabled: boolean;
  onGoTo(step: DraftStep): void;
  onSeek(time: number): void;
}) {
  return (
    <div className="relative min-w-0 flex-1 pt-8 pb-2">
      {/* Inset by half the thumb, so each number sits right above its moment. */}
      <div className="absolute inset-x-2 top-0 h-6">
        {steps.map(
          (step, i) =>
            step.t !== null && (
              <button
                key={step.id}
                type="button"
                tabIndex={-1}
                aria-label={`Go to ${stepName(step, i)}`}
                onClick={() => onGoTo(step)}
                style={{ left: `${(step.t / duration) * 100}%` }}
                className={`absolute -translate-x-1/2 cursor-pointer rounded-lg ${
                  selected === step.id ? "z-10 outline-2 outline-offset-2 outline-ink" : ""
                }`}
              >
                <StepMark number={i + 1} reached={step.t <= time} />
              </button>
            ),
        )}
      </div>
      <input
        type="range"
        aria-label="Position in the recording"
        aria-valuetext={formatTime(time, true)}
        min={0}
        max={duration}
        step={0.1}
        value={time}
        disabled={disabled}
        onChange={(e) => onSeek(Number(e.target.value))}
        style={{ "--share": time / duration } as React.CSSProperties}
        className="slider block w-full cursor-pointer"
      />
    </div>
  );
}
