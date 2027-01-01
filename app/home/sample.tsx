"use client";

import { useEffect, useRef, useState } from "react";
import { Face } from "@/app/light/frame";
import type { PlayerRef } from "@/app/r/[token]/player";
import { Room } from "@/app/r/[token]/watch";
import type { NewReply } from "@/lib/reply-rules";
import type { Reply } from "@/lib/story";
import { useSeen, useStill } from "./motion";
import { SAMPLE_COMMENTS, SAMPLE_SENDER, SAMPLE_TITLE, SAMPLE_VIDEO } from "./sample-data";
import css from "./sample.module.css";

/** The real watch page, on the home page. What someone writes here stays in their browser. */
export function Sample() {
  const box = useRef<HTMLElement>(null);
  const player = useRef<PlayerRef>(null);
  const [saved, setSaved] = useState(SAMPLE_COMMENTS);
  const seen = useSeen(box, { threshold: 0.2 });
  const still = useStill();

  useEffect(() => {
    if (still || !seen) return;
    const sample = player.current;
    sample?.play();
    return () => sample?.pause();
  }, [seen, still]);

  return (
    <section ref={box} id="sample" aria-label="A sample video" className={css.shell}>
      <header>
        <Face {...SAMPLE_SENDER} />
        <p>
          <b>{SAMPLE_TITLE}</b>
          <span>From {SAMPLE_SENDER.name}</span>
        </p>
        <small>This is a sample. Go on, comment on it.</small>
      </header>
      <div className={css.room}>
        <Room
          ref={player}
          video={SAMPLE_VIDEO}
          saved={saved}
          isSample
          send={async (comment: NewReply) => {
            setSaved((now) => [...now, { ...comment, fromLink: true, createdAt: Date.now() } as Reply]);
            return { saved: true };
          }}
        />
      </div>
    </section>
  );
}
