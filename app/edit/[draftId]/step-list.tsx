import { StepMark } from "@/app/marks";
import { formatTime, stepName, type stepProblem } from "@/lib/steps";
import type { DraftStep } from "@/lib/types";

/** The steps of the recording: name them, move them, remove them. */
export function StepList({
  steps,
  isRetake,
  selected,
  naming,
  time,
  problem,
  disabled,
  onSelect,
  onGoTo,
  onNamed,
  onRename,
  onMove,
  onRemove,
}: {
  steps: DraftStep[];
  isRetake: boolean;
  selected: string | null;
  /** The step whose name field takes the cursor when it appears. */
  naming: string | null;
  time: number;
  problem: ReturnType<typeof stepProblem>;
  disabled: boolean;
  onSelect(step: DraftStep): void;
  onGoTo(step: DraftStep): void;
  /** Enter was pressed in a name. */
  onNamed(): void;
  onRename(step: DraftStep, label: string): void;
  onMove(step: DraftStep): void;
  onRemove(step: DraftStep): void;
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
            {isRetake ? (
              <span className="min-w-0 flex-1 py-1.5 wrap-anywhere">{stepName(step, i)}</span>
            ) : (
              <input
                aria-label={`Name of step ${i + 1}`}
                placeholder={`Name step ${i + 1}`}
                value={step.label}
                disabled={disabled}
                maxLength={120}
                autoFocus={step.id === naming}
                onKeyDown={(e) => {
                  // Named. The next thing to do is play on.
                  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                  e.preventDefault(); // or this same key press also starts the video
                  onNamed();
                }}
                onFocus={() => onSelect(step)}
                onChange={(e) => onRename(step, e.target.value)}
                className="min-w-0 flex-1 rounded-md bg-transparent px-1 py-1.5 placeholder:text-muted"
              />
            )}
            {step.t !== null ? (
              <button
                type="button"
                aria-label={`Go to ${stepName(step, i)} at ${formatTime(step.t, true)}`}
                className="link px-1 text-sm"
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
              {!isRetake && (
                <button
                  type="button"
                  disabled={disabled}
                  className="link"
                  onClick={() => onRemove(step)}
                >
                  Remove
                </button>
              )}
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
