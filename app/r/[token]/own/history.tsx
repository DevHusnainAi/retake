import { Icon } from "@/app/icons";
import { LocalTime } from "@/app/local-time";
import { AiName } from "@/app/r/[token]/ai-name";
import css from "@/app/r/[token]/watch.module.css";
import { STATUS_WORDS } from "@/lib/report-rules";
import type { Story } from "@/lib/story";
import type { Recording } from "@/lib/types";

/** What happened to a video besides its comments, closed until someone wants to know. */
export function History({
  createdAt,
  claims,
  retakes,
  open,
  onOpen,
}: Pick<Story, "createdAt" | "claims"> & {
  retakes: Recording[];
  /** The retake on the screen. */
  open: Recording | undefined;
  onOpen(id: string): void;
}) {
  const events = [
    { at: createdAt, text: "Recorded" },
    ...claims.map(({ at, agent }) => ({
      at,
      text: (
        <>
          Said to be changed
          {agent && <AiName name={agent} />}
        </>
      ),
    })),
    ...retakes.map(({ id, createdAt: at, verdict }, i) => ({
      at,
      text: (
        <>
          {retakes.length === 1 ? (
            `Recording ${i + 2}`
          ) : (
            <button type="button" aria-current={id === open?.id || undefined} onClick={() => onOpen(id)}>
              Recording {i + 2}
            </button>
          )}
          <span>{verdict ? STATUS_WORDS[verdict] : "No result yet"}</span>
        </>
      ),
    })),
  ].sort((a, b) => a.at - b.at);

  return (
    <details className={css.history}>
      <summary>
        History
        <Icon name="open" className="size-3" />
      </summary>
      <ol aria-label="History">
        {events.map(({ at, text }, i) => (
          <li key={i}>
            {text}
            <LocalTime ms={at} />
          </li>
        ))}
      </ol>
    </details>
  );
}
