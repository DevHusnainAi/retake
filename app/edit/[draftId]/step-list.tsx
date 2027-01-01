import { StepMark } from "@/app/marks";
import { formatTime, stepName, type stepProblem } from "@/lib/steps";
import type { DraftStep } from "@/lib/types";

/** The steps of the retake: go to them, and move them. */
export function StepList({
  steps,
  selected,
  time,
  problem,
  disabled,
  onGoTo,
  onMove,
}: {
  steps: DraftStep[];
  selected: string | null;
  time: number;
  problem: ReturnType<typeof stepProblem>;
  disabled: boolean;
  onGoTo(step: DraftStep): void;
  onMove(step: DraftStep): void;
}) {
  return (
    <ol className="-mx-2">
      {steps.map((step, i) => (
        <li
          key={step.id}
          className={`rounded-xl px-2 py-1.5 ${selected === step.id ? "bg-background" : ""}`}
        >
          <div className="flex items-center gap-3">
            <StepMark number={i + 1} reached={step.t !== null && step.t <= time} />
            <span className="min-w-0 flex-1 py-1.5 wrap-anywhere">{stepName(step, i)}</span>
            {step.t !== null ? (
              <button
                type="button"
                aria-label={`Go to ${stepName(step, i)} at ${formatTime(step.t, true)}`}
                className="link mono px-1"
                onClick={() => onGoTo(step)}
              >
                {formatTime(step.t, true)}
              </button>
            ) : (
              <span className="text-sm text-muted">Not marked</span>
            )}
          </div>
          {selected === step.id && step.t !== null && (
            <div className="flex gap-5 pb-1 pl-11 text-sm font-bold">
              <button
                type="button"
                disabled={disabled}
                className="link"
                onClick={() => onMove(step)}
              >
                Move to {formatTime(time, true)}
              </button>
            </div>
          )}
          {problem?.index === i && step.t !== null && (
            <p role="alert" className="pb-2 pl-11 text-sm font-bold">
              {problem.text}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
