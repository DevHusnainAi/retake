import { formatTime, LIMIT } from "@/lib/steps";
import { Dot, LiveButtons, type LiveProps } from "./live";

/** Below the stage while it records: the same bar as under a video. */
export function LiveBar(live: LiveProps) {
  const { elapsed, paused, draft } = live.phase;
  const along = (t: number) => `${(t / LIMIT) * 100}%`;
  return (
    <div className="bar">
      <p role="status" className="flex items-center gap-2.5 font-semibold">
        <Dot paused={paused} />
        {paused ? "Paused" : "Recording"}
      </p>
      <div aria-hidden="true" className="timeline relative h-1.5 rounded-full bg-track max-lg:my-2">
        <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: along(elapsed) }} />
        {draft.steps.map(
          (step) =>
            step.t !== null && (
              <span
                key={step.id}
                className="absolute -inset-y-1 w-0.5 rounded-full bg-ink"
                style={{ left: along(step.t) }}
              />
            ),
        )}
      </div>
      <p className="text-muted tabular-nums max-lg:ml-auto">
        <span role="timer" className="font-semibold text-ink">
          {formatTime(elapsed)}
        </span>{" "}
        / {formatTime(LIMIT)}
      </p>
      <div className="actions flex gap-2 max-lg:[&>*]:flex-1 max-md:flex-wrap max-md:[&>:first-child]:max-w-none max-md:[&>:first-child]:basis-full">
        <LiveButtons {...live} />
      </div>
    </div>
  );
}
