"use client";

import { useEffect, useRef, useState } from "react";
import { LateVideo } from "./late-video";
import { play, useFrames, useStill } from "./motion";
import { Card } from "./reveal";
import styles from "./home.module.css";

const STEPS = ["Pick the weekend", "Add a guest", "Look at the total"];
/** Seconds in both videos where each part ends: what comes before the first step, and the three steps. */
const ENDS = [
  [1.77, 3.967, 5.121, 8.15],
  [1.784, 4.512, 5.788, 8.45],
];
const startOf = (side: number, part: number) => (part === 0 ? 0 : ENDS[side][part - 1]);
/** Milliseconds on the last picture before it starts again. */
const REST = 2500;

/** Before and After, step by step: the side that gets to the end of a step first waits for the other.
 * The player of the app does more and looks different, see lib/use-side-by-side.ts. */
export function StepPlayer() {
  const box = useRef<HTMLDivElement>(null);
  const before = useRef<HTMLVideoElement>(null);
  const after = useRef<HTMLVideoElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const restUntil = useRef(0);
  const still = useStill();
  const [live, setLive] = useState(false);
  /** 0 is before the first step. */
  const [part, setPart] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        // With less motion it only starts with a press, and coming into view must not end that.
        if (entry.isIntersecting && still) return;
        restUntil.current = 0;
        setLive(entry.isIntersecting);
      },
      { threshold: 0.4 },
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, [still]);

  useEffect(() => {
    if (!live) return;
    const videos = [before.current!, after.current!];
    videos.forEach(play);
    return () => videos.forEach((video) => video.pause());
  }, [live]);

  function seek(to: number) {
    restUntil.current = 0;
    setPart(to);
    setDone(false);
    [before, after].forEach((video, side) => {
      video.current!.currentTime = startOf(side, to);
      play(video.current!);
    });
  }

  useFrames(live, (now) => {
    const videos = [before.current!, after.current!];
    const through = videos.map((video, side) => video.ended || video.currentTime >= ENDS[side][part] - 0.02);
    if (through[0] && through[1]) {
      if (part < STEPS.length) {
        setPart(part + 1);
        videos.forEach(play);
      } else if (!restUntil.current) {
        restUntil.current = now + REST;
        videos.forEach((video) => video.pause());
      } else if (now > restUntil.current) {
        seek(0);
      }
    } else {
      videos.forEach((video, side) => {
        if (through[side]) video.pause();
        else if (video.paused && !still) play(video);
      });
    }
    setWaiting(through[0] && !through[1]);
    setDone(restUntil.current > 0);
    const shares = videos.map((video, side) => {
      const start = startOf(side, part);
      return (video.currentTime - start) / (ENDS[side][part] - start);
    });
    rail.current!.style.setProperty("--done", String(Math.max(0, Math.min(1, ...shares))));
  });

  return (
    <Card className={`${styles.play} ${done ? styles.done : ""}`}>
      <div ref={box}>
        <div className={styles.sides}>
          <div className={`${styles.side} ${styles.before}`}>
            <div className={styles.tag}>
              Before
              <span className={`${styles.wait} ${waiting ? styles.on : ""}`}>Waiting for After</span>
            </div>
            <LateVideo ref={before} src="/landing/before.mp4" poster="/landing/before.webp" width={1280} height={720} />
          </div>
          <div className={`${styles.side} ${styles.after}`}>
            <div className={styles.tag}>
              After
              <span className={styles.ok}>Fixed</span>
            </div>
            <LateVideo ref={after} src="/landing/after.mp4" poster="/landing/after.webp" width={1280} height={720} />
          </div>
        </div>
        <div ref={rail} className={styles.rail}>
          {STEPS.map((name, index) => (
            <button
              key={name}
              type="button"
              className={`${styles.step} ${index + 1 < part ? styles.past : ""}`}
              aria-current={index + 1 === part ? "step" : undefined}
              onClick={() => {
                setLive(true);
                seek(index + 1);
              }}
            >
              <i />
              <b>{index + 1}</b>
              {name}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
