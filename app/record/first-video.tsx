import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { showVideo } from "@/lib/show-video";
import { formatTime } from "@/lib/steps";
import type { Playable } from "@/lib/types";
import css from "./first-video.module.css";

/** The video that is recorded again, in small: to see what to do, and whether it was the same. */
export function FirstVideo({
  ref,
  video: { video, still, duration },
  onTime,
}: {
  ref?: React.RefObject<HTMLVideoElement | null>;
  video: Playable;
  onTime?(time: number): void;
}) {
  // Kept, so a page refresh that brings a new address does not restart it.
  const [source] = useState(video);
  const own = useRef<HTMLVideoElement>(null);
  const element = ref ?? own;
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => showVideo(element.current!, source), [element, source]);

  return (
    <figure className={css.first}>
      <div className={css.picture}>
        <video
          ref={element}
          poster={still}
          preload="metadata"
          playsInline
          aria-label="The first video"
          // The browser's own, because they can also make it big.
          controls={started}
          onPlay={() => setStarted(true)}
          onSeeking={() => setStarted(true)}
          onTimeUpdate={(event) => onTime?.(event.currentTarget.currentTime)}
          onError={() => setFailed(true)}
        />
        {!started && !failed && (
          <button type="button" aria-label="Play the first video" onClick={() => element.current?.play().catch(() => {})}>
            <span>
              <Icon name="play" className="size-4" />
            </span>
          </button>
        )}
      </div>
      <figcaption>{failed ? "The first video did not load" : `The first video, ${formatTime(duration)}`}</figcaption>
    </figure>
  );
}
