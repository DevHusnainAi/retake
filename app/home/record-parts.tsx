"use client";

import { useEffect, useRef, useState } from "react";
import { LateVideo } from "./late-video";
import { play, useFrames, useSeen, useStill } from "./motion";
import { Window } from "./window";
import styles from "./home.module.css";

/** Where each part starts in the video, in seconds. */
const PARTS = [
  { at: 0, name: "Press record", text: "Your screen, plus microphone and camera if you like." },
  { at: 1.5, name: "Mark each step", text: "One press per step. Missed one? Add it after." },
  { at: 8.05, name: "Name them", text: "Then save. Nothing is uploaded before that." },
];
const END = 14.1;

/** The three parts of recording follow the video, and the picture moves in on what matters. */
export function RecordParts() {
  const list = useRef<HTMLDivElement>(null);
  const shot = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const seen = useSeen(shot, { threshold: 0.3 });
  const still = useStill();
  const [part, setPart] = useState(0);

  useEffect(() => {
    if (!seen || still) return;
    const clip = video.current!;
    play(clip);
    return () => clip.pause();
  }, [seen, still]);

  useFrames(seen, () => {
    const time = video.current!.currentTime;
    const now = PARTS.findLastIndex(({ at }) => time >= at);
    const { at } = PARTS[now];
    setPart(now);
    list.current!.style.setProperty("--done", String(Math.min(1, (time - at) / ((PARTS[now + 1]?.at ?? END) - at))));
  });

  function go(to: number) {
    video.current!.currentTime = PARTS[to].at + 0.02;
    if (!still) play(video.current!);
  }

  return (
    <>
      <div ref={list} className={styles.parts}>
        {PARTS.map(({ name, text }, index) => (
          <button
            key={name}
            type="button"
            className={index < part ? styles.past : undefined}
            aria-current={index === part ? "step" : undefined}
            onClick={() => go(index)}
          >
            <i />
            <b>{name}</b>
            <small>{text}</small>
          </button>
        ))}
      </div>
      <div ref={shot} className={styles.shot} data-part={part}>
        <Window>
          <div className={styles.camera}>
            <LateVideo
              ref={video}
              src="/landing/record.mp4"
              poster="/landing/recording.webp"
              width={2040}
              height={1276}
              onEnded={() => go(0)}
            />
          </div>
        </Window>
      </div>
    </>
  );
}
