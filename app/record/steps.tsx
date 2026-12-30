import { StepMark } from "@/app/marks";
import { formatTime, stepName } from "@/lib/steps";
import type { DraftStep } from "@/lib/types";

/** The steps marked so far or, for a retake, the ones to do again. */
export function Steps({
  title = "Steps",
  steps,
  next = -1,
  inRow = false,
}: {
  title?: string;
  steps: DraftStep[];
  /** The one to do now. */
  next?: number;
  /** Next to each other, for below the stage. */
  inRow?: boolean;
}) {
  return (
    <section aria-label={title}>
      <h2 className={inRow ? "sr-only" : "mb-3 font-semibold"}>{title}</h2>
      <ol className={inRow ? "-mx-2 flex flex-wrap" : "divide-y divide-line border-y border-line"}>
        {steps.map((step, i) => (
          <li
            key={step.id}
            aria-current={i === next ? "step" : undefined}
            className={`flex items-baseline gap-3 ${inRow ? "rounded-xl px-2 py-1.5" : "py-2.5"} ${i === next ? "bg-soft font-semibold" : ""}`}
          >
            <StepMark number={i + 1} reached={step.t !== null} />
            <span className="min-w-0 wrap-anywhere">{stepName(step, i)}</span>
            {step.t !== null && <span className="mono leading-6 text-muted">{formatTime(step.t)}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
