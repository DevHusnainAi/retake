import light from "@/app/light/light.module.css";
import { formatTime, stepName } from "@/lib/steps";
import type { DraftStep } from "@/lib/types";
import css from "./steps.module.css";

/** Marks the next step of the first video, and is gone once all of them have their moment. */
export function MarkButton({ steps, onMark }: { steps: DraftStep[]; onMark(): void }) {
  const next = steps.findIndex((step) => step.t === null);
  if (next < 0) return null;
  return (
    <button type="button" className={`${light.quiet} ${css.mark}`} onClick={onMark}>
      <span>Mark: {stepName(steps[next], next)}</span>
    </button>
  );
}

/** What to do again, and what is done. */
export function StepLine({ steps }: { steps: DraftStep[] }) {
  const next = steps.findIndex((step) => step.t === null);
  return (
    <ol aria-label="Steps" className={css.line}>
      {steps.map((step, i) => (
        <li key={step.id} aria-current={i === next ? "step" : undefined} data-marked={step.t !== null || undefined}>
          <b>{i + 1}</b>
          <span>{stepName(step, i)}</span>
          {step.t !== null && <time>{formatTime(step.t)}</time>}
        </li>
      ))}
    </ol>
  );
}
