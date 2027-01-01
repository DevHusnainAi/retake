import light from "@/app/light/light.module.css";
import css from "@/app/record/steps.module.css";
import { formatTime, stepName, type stepProblem } from "@/lib/steps";
import type { DraftStep } from "@/lib/types";

/** The steps of a retake. Press one to go there. What is marked or moved goes to where the video is. */
export function StepList({
  steps,
  start,
  selected,
  wrong,
  disabled,
  onGoTo,
  onMark,
  onMove,
}: {
  steps: DraftStep[];
  /** What was cut off before the first picture. */
  start: number;
  selected: string | null;
  wrong: ReturnType<typeof stepProblem>;
  disabled: boolean;
  onGoTo(step: DraftStep): void;
  /** The next one without a moment. */
  onMark(): void;
  onMove(step: DraftStep): void;
}) {
  const next = steps.findIndex((step) => step.t === null);
  return (
    <ol aria-label="Steps" className={css.list}>
      {steps.map((step, i) => {
        const moves = step.t !== null && selected === step.id;
        return (
          <li key={step.id} data-open={moves || i === next || undefined} data-marked={step.t !== null || undefined}>
            <button type="button" disabled={step.t === null} onClick={() => onGoTo(step)}>
              <b>{i + 1}</b>
              <span>{stepName(step, i)}</span>
              <time>{step.t === null ? "Not marked" : formatTime(step.t - start, true)}</time>
            </button>
            {(moves || i === next) && (
              <button
                type="button"
                className={light.quiet}
                disabled={disabled}
                onClick={() => (moves ? onMove(step) : onMark())}
              >
                {moves ? "Move here" : "Mark here"}
              </button>
            )}
            {wrong?.index === i && step.t !== null && <p role="alert">{wrong.text}</p>}
          </li>
        );
      })}
    </ol>
  );
}
