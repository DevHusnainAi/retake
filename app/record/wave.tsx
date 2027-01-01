"use client";

import { useEffect, useRef } from "react";
import css from "./record.module.css";

const QUIET_AFTER = 4000;
const EVERY = 70;
const BARS = 56;

/** Your voice as it comes in, newest on the right. Tells when nothing does. */
export function Wave({ stream, still = false, onQuiet }: {
  stream: MediaStream;
  /** Holds the bars, while a recording is paused. */
  still?: boolean;
  onQuiet?(quiet: boolean): void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const holds = useRef(still);
  useEffect(() => {
    holds.current = still;
  }, [still]);

  useEffect(() => {
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    audio.createMediaStreamSource(stream).connect(analyser);
    // Without an earlier click on the page the browser holds the sound back.
    const wake = () => void audio.resume().catch(() => {}); // closed before it got going
    document.addEventListener("pointerdown", wake);
    const samples = new Float32Array(analyser.fftSize);
    const levels = new Array<number>(BARS).fill(0);
    let heard = performance.now();

    const timer = setInterval(() => {
      if (holds.current) return;
      analyser.getFloatTimeDomainData(samples);
      const loudest = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
      if (loudest > 0.02 || audio.state !== "running") heard = performance.now();
      onQuiet?.(performance.now() - heard > QUIET_AFTER);
      levels.push(Math.min(1, Math.sqrt(loudest) * 1.15));
      levels.shift();
      [...(box.current?.children ?? [])].forEach((bar, i) => {
        (bar as HTMLElement).style.transform = `scaleY(${Math.max(0.1, levels[i])})`;
      });
    }, EVERY);
    return () => {
      clearInterval(timer);
      document.removeEventListener("pointerdown", wake);
      void audio.close();
    };
  }, [stream, onQuiet]);

  return (
    <div ref={box} aria-hidden="true" className={css.wave}>
      {Array.from({ length: BARS }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}
