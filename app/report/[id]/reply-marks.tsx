import { formatTime } from "@/lib/steps";
import type { Reply } from "@/lib/story";
import { findMoment, type Segment } from "@/lib/sync";
import { barWidth, gaps, share } from "./controls";

/** A dot over the timeline for each reply, to press with a finger, a mouse or the keyboard. */
export function ReplyMarks({
  segments,
  replies = [],
  seek,
}: {
  segments: Segment[];
  replies?: Reply[];
  seek(index: number, time: number): void;
}) {
  if (replies.length === 0) return null;
  const marks = replies.flatMap((reply) => {
    const at = findMoment(segments, reply);
    return at ? [{ ...reply, ...at }] : [];
  });
  return (
    <ol aria-label="Replies" className={`pointer-events-none absolute inset-0 ${gaps(segments)}`}>
      {segments.map((segment, i) => (
        <li key={i} className={`relative ${barWidth(segment)}`}>
          {marks
            .filter((mark) => mark.index === i)
            .map(({ name, text, time, seconds, createdAt }) => (
              <button
                key={`${createdAt} ${text}`}
                type="button"
                title={`${name}: ${text}`}
                aria-label={`${formatTime(time, true)} ${name}: ${text}`}
                onClick={() => seek(i, time)}
                className="pointer-events-auto absolute inset-y-0 flex w-7 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full"
                style={{ left: `${share(seconds, segment.length) * 100}%` }}
              >
                <span className="size-2.5 rounded-full bg-ink ring-2 ring-background" />
              </button>
            ))}
        </li>
      ))}
    </ol>
  );
}
