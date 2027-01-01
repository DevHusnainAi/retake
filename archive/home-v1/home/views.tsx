"use client";

import { useEffect, useRef, useState } from "react";
import { LateVideo } from "./late-video";
import { play, useFrames, useSeen, useStill } from "./motion";
import { Picture } from "./picture";
import { Window } from "./window";
import styles from "./home.module.css";

const VIEWS = [
  { name: "The proof", text: "Play both, then say it’s fixed.", picture: "fixed", size: [2040, 1276] },
  { name: "Recording", text: "Mark each step while it happens.", picture: "recording", size: [2040, 1276] },
  { name: "Library", text: "What needs you comes first.", picture: "library", size: [2720, 1700] },
  { name: "Story", text: "Every try, reply and result.", picture: "story", size: [2720, 1700] },
  { name: "On a phone", text: "Watch the bug, press “I fixed it”.", picture: "phone1", size: [780, 1688] },
] as const;

/** The app in five views, one at a time. */
export function Views() {
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const proof = useRef<HTMLVideoElement>(null);
  const recording = useRef<HTMLVideoElement>(null);
  const seen = useSeen(stage, { threshold: 0.15 });
  const still = useStill();
  const [at, setAt] = useState(0);
  /** What someone pressed. Until then it plays, unless they asked for less motion. */
  const [chosen, setChosen] = useState<"play" | "pause">();
  const playing = chosen ? chosen === "play" : !still;
  const clipOf = (view: number) => [proof, recording][view]?.current;

  function show(view: number) {
    const next = (view + VIEWS.length) % VIEWS.length;
    const clip = clipOf(next);
    // Not at 0 already: that would swap its picture for the first frame.
    if (clip?.currentTime) clip.currentTime = 0;
    setAt(next);
  }

  useEffect(() => {
    const clip = [proof, recording][at]?.current;
    if (!clip || !seen || !playing) return;
    play(clip);
    return () => clip.pause();
  }, [at, seen, playing]);

  useFrames(seen, () => {
    const clip = clipOf(at);
    if (!clip?.duration) return;
    const line = strip.current!.children[at].querySelector("u")!;
    line.style.transform = `scaleX(${clip.currentTime / clip.duration})`;
  });

  /** It leans a little toward the mouse. */
  function lean({ currentTarget, pointerType, clientX, clientY }: React.PointerEvent<HTMLElement>) {
    if (still || pointerType !== "mouse") return;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    currentTarget.style.setProperty("--ry", `${((clientX - left) / width - 0.5) * 5}deg`);
    currentTarget.style.setProperty("--rx", `${(0.5 - (clientY - top) / height) * 4}deg`);
  }
  function straighten({ currentTarget }: React.PointerEvent<HTMLElement>) {
    currentTarget.style.removeProperty("--rx");
    currentTarget.style.removeProperty("--ry");
  }

  const view = (index: number) => `${styles.view} ${index === at ? styles.on : ""}`;
  return (
    <>
      <div ref={stage} className={styles.stage} onPointerMove={lean} onPointerLeave={straighten}>
        <div className={view(0)}>
          <Window>
            <video
              ref={proof}
              src="/landing/fixed.mp4"
              poster="/landing/fixed.webp"
              width={2040}
              height={1276}
              muted
              playsInline
              loop
            />
          </Window>
        </div>
        <div className={view(1)}>
          <Window>
            <LateVideo
              ref={recording}
              src="/landing/record.mp4"
              poster="/landing/recording.webp"
              width={2040}
              height={1276}
              loop
            />
          </Window>
        </div>
        <div className={view(2)}>
          <Window>
            <Picture
              name="library"
              size={VIEWS[2].size}
              alt="The library: six bugs, with the ones that need you first"
            />
          </Window>
        </div>
        <div className={view(3)}>
          <Window>
            <Picture
              name="story"
              size={VIEWS[3].size}
              alt="The story of one bug, from the report to the second retake"
            />
          </Window>
        </div>
        <div className={view(4)}>
          <div className={styles.phones}>
            <div className={styles.phone}>
              <Picture name="phone1" size={VIEWS[4].size} alt="A bug on a phone, with an I fixed it button" />
            </div>
            <div className={styles.phone}>
              <Picture name="phone2" size={VIEWS[4].size} alt="The same bug after pressing the button" />
            </div>
          </div>
        </div>
        <button
          type="button"
          className={`${styles.arrow} ${styles.previous}`}
          aria-label="Previous view"
          onClick={() => show(at - 1)}
        >
          <Arrow d="m15 5-7 7 7 7" />
        </button>
        <button
          type="button"
          className={`${styles.arrow} ${styles.next}`}
          aria-label="Next view"
          onClick={() => show(at + 1)}
        >
          <Arrow d="m9 5 7 7-7 7" />
        </button>
        {at < 2 && (
          <button type="button" className={styles.pause} onClick={() => setChosen(playing ? "pause" : "play")}>
            {playing ? "Pause" : "Play"}
          </button>
        )}
      </div>
      <p className={styles.caption} aria-live="polite">
        <b>{VIEWS[at].name}</b> {VIEWS[at].text}
      </p>
      <div ref={strip} className={styles.strip}>
        {VIEWS.map(({ name, picture, size }, index) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={index === at}
            onClick={() => show(index)}
          >
            <Picture name={picture} size={size} />
            <u />
            <span className={styles.name} aria-hidden="true">
              {name}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

const Arrow = ({ d }: { d: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
