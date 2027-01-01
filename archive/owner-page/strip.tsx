import { useState } from "react";
import { SIDES } from "@/lib/sync";
import { Bars, barWidth, gaps, lengthOf } from "./controls";
import type { Reply } from "@/lib/story";
import { ReplyMarks } from "./reply-marks";
import type { Player } from "./side-by-side";
import { NAME } from "./stage";

const seconds = (t: number) => `${t.toFixed(1)} s`;

/** One bar for each step, to press or drag along. For keyboards and screen readers there is a button
 * on each. The name of a step shows above it. */
export function Strip({ player, replies }: { player: Player; replies?: Reply[] }) {
  const { segments, index } = player;
  const [over, setOver] = useState<number | null>(null);
  const hover = (i: number) => ({
    onPointerEnter: (event: React.PointerEvent) => event.pointerType === "mouse" && setOver(i),
    onPointerLeave: () => setOver(null),
  });

  return (
    <section aria-label="Steps" className="timeline relative">
      <Bars {...player} hover={hover} />
      <ol className={`pointer-events-none absolute inset-0 ${gaps(segments)}`}>
        {segments.map((segment, i) => (
          <li key={i} className={`relative ${barWidth(segment)}`}>
            <button
              type="button"
              aria-current={i === index ? "step" : undefined}
              onClick={() => player.seek(i)}
              className="group block size-full rounded-full"
            >
              <span className="sr-only">
                {segment.step === null ? segment.label : `${segment.step + 1} ${segment.label}`}
              </span>
              <span
                aria-hidden="true"
                className={`absolute bottom-full z-20 mb-2 w-max max-w-72 rounded-xl bg-raised px-3 py-2 text-left text-sm group-focus-visible:block ${
                  i < segments.length / 2 ? "left-0" : "right-0"
                } ${over === i ? "block" : "hidden"}`}
              >
                <span className="block font-semibold wrap-anywhere">{segment.label}</span>
                <span className="flex gap-4">
                  {SIDES.map((side) => (
                    <span key={side}>
                      {NAME[side]} {seconds(lengthOf(segment, side))}
                    </span>
                  ))}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <ReplyMarks {...player} replies={replies} />
    </section>
  );
}
