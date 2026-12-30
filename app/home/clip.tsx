"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./sections.module.css";

/** A short silent film from public/home. Nothing of it loads until it is near, and it plays only while
 * it is in view. With reduced motion there is the picture of how it ends, until someone presses Play. */
export function Clip({ name, label, width, height }: {
  name: string;
  label: string;
  width: number;
  height: number;
}) {
  const video = useRef<HTMLVideoElement>(null);
  /** What someone chose with the button. It wins over scrolling. */
  const chosen = useRef<"play" | "pause">(null);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = video.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const nearby = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      rootMargin: "600px",
    });
    const inView = new IntersectionObserver(
      ([entry]) => {
        const wanted = chosen.current ? chosen.current === "play" : !still.matches;
        // A browser may refuse to play by itself: then the picture and the button are there.
        if (entry.isIntersecting && wanted) element.play().catch(() => {});
        else element.pause();
      },
      { threshold: 0.4 },
    );
    nearby.observe(element);
    inView.observe(element);
    return () => {
      nearby.disconnect();
      inView.disconnect();
    };
  }, []);

  function toggle() {
    const element = video.current!;
    chosen.current = element.paused ? "play" : "pause";
    if (element.paused) element.play().catch(() => {});
    else element.pause();
  }

  return (
    <figure className={styles.clip}>
      <video
        ref={video}
        src={`/home/${name}.mp4`}
        poster={near ? `/home/${name}.webp` : undefined}
        preload="none"
        width={width}
        height={height}
        aria-label={label}
        muted
        loop
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button type="button" className="link text-sm text-muted" onClick={toggle}>
        {playing ? "Pause" : "Play"}
        <span className="sr-only"> this clip</span>
      </button>
    </figure>
  );
}
