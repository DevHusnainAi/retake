import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { formatTime } from "@/lib/steps";
import { REACTIONS } from "./people";
import type { Placed } from "./watch";
import css from "./watch.module.css";

// What lies over the picture of a player.

/** Until the first play. */
export const Start = ({ duration, onStart }: { duration: number; onStart(): void }) => (
  <button type="button" className={css.start} onClick={onStart} aria-label="Play video">
    <Icon name="play" className="size-5" />
    Play <span>{formatTime(duration)}</span>
  </button>
);

/** The reactions, when the video reaches them. */
export const Floats = ({ marks, time, on }: { marks: Placed[]; time: number; on: boolean }) => (
  <div className={css.floats} aria-hidden="true">
    {on &&
      marks
        .filter(({ text, time: at }) => REACTIONS.includes(text) && at !== null && at <= time + 0.1 && time - at < 1.8)
        .map((mark, i) => (
          <span key={`${mark.createdAt}-${i}`} style={{ left: `${12 + ((mark.createdAt / 7 + i * 23) % 60)}%` }}>
            {mark.text}
          </span>
        ))}
  </div>
);

export const Failed = ({ onRetry }: { onRetry(): void }) => (
  <div role="alert" className={css.failed}>
    <p>The video did not load.</p>
    <button type="button" className={light.quiet} onClick={onRetry}>
      Try again
    </button>
  </div>
);
