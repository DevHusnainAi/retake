import { LocalTime } from "@/app/local-time";
import { STATUS_TEXT } from "@/lib/report-rules";
import type { Recording } from "@/lib/types";

export type StoryEvent = {
  /** Milliseconds since the epoch. */
  at: number;
  text: string;
  result?: string;
  /** The retake that this event opens. */
  opens?: string;
};

/** What happened, from what is saved with a report. */
export function storyOf(
  { createdAt, fixClaimedAt }: { createdAt: number; fixClaimedAt: number | null },
  retakes: (Pick<Recording, "createdAt" | "verdict"> & { id?: string })[],
): StoryEvent[] {
  return [
    { at: createdAt, text: "Reported" },
    ...retakes.map(({ id, createdAt, verdict }, i) => ({
      at: createdAt,
      text: `Retake ${i + 1}`,
      result: verdict ? STATUS_TEXT[verdict] : "No result yet",
      opens: id,
    })),
    ...(fixClaimedAt === null ? [] : [{ at: fixClaimedAt, text: "Marked as fixed" }]),
  ].sort((a, b) => a.at - b.at);
}

/** The oldest first. With `onOpen` the retakes can be opened, and `open` is the one on the screen. */
export function Story({
  events,
  open,
  onOpen,
}: {
  events: StoryEvent[];
  open?: string;
  onOpen?(id: string): void;
}) {
  return (
    <section aria-labelledby="story" className="mt-8 max-w-3xl">
      <h2 id="story" className="mb-2 font-semibold">
        Story
      </h2>
      <ol className="divide-y divide-line border-y border-line">
        {events.map(({ at, text, result, opens }, i) => {
          const row = (
            <>
              <span>{text}</span>
              {result && <span className="text-muted">{result}</span>}
              <span className="ml-auto text-sm font-normal text-muted">
                <LocalTime ms={at} />
              </span>
            </>
          );
          const look = "flex min-h-12 w-full flex-wrap items-center gap-x-3 py-2 text-left";
          return (
            <li key={i}>
              {opens && onOpen ? (
                <button
                  type="button"
                  aria-current={opens === open || undefined}
                  onClick={() => onOpen(opens)}
                  className={`tap ${look} aria-[current]:font-semibold`}
                >
                  {row}
                </button>
              ) : (
                <div className={look}>{row}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
