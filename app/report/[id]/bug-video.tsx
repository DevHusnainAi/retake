"use client";

import { useEffect, useRef, useState } from "react";
import { StepMark } from "@/app/marks";
import { retryVideo, showVideo } from "@/lib/show-video";
import { formatTime } from "@/lib/steps";
import { pairSteps } from "@/lib/sync";
import type { Playable } from "@/lib/types";
import { usePlayerKeys } from "@/lib/use-player-keys";
import { Bars, Controls, releaseFocus, SoundButton } from "./controls";

/** iPhones can only show the video itself in full screen. */
type AppleVideo = HTMLVideoElement & { webkitEnterFullscreen?(): void };

/** The bug on its own, before there is a retake to compare it with. */
export function BugVideo({ recording, action }: { recording: Playable; action: React.ReactNode }) {
  const { steps } = recording;
  // Kept, so a page refresh that brings a new address does not restart the video.
  const [{ video, segments }] = useState(() => ({
    video: recording.video,
    segments: pairSteps(recording, recording),
  }));
  const ref = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [sound, setSound] = useState(true);
  const [full, setFull] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => showVideo(ref.current!, video), [video]);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // timeupdate only fires four times a second, too rough for a bar that fills.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      if (ref.current) setTime(ref.current.currentTime);
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const index = Math.max(0, segments.findLastIndex((segment) => segment.start <= time));
  const reached = segments[index].step ?? -1;

  function toggle() {
    const element = ref.current;
    if (!element || failed) return;
    if (element.paused) element.play().catch(() => {}); // pausing again before it got going
    else element.pause();
  }

  function seek(i: number, t = segments[i].start) {
    ref.current!.currentTime = t + 0.001; // never the frame before it
    setTime(t);
  }

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box.current?.requestFullscreen) box.current.requestFullscreen().catch(console.error);
    else (ref.current as AppleVideo).webkitEnterFullscreen?.();
  }

  usePlayerKeys(toggle, (by) => {
    const next = Math.max(0, index + by);
    if (segments[next]) seek(next);
  });

  return (
    // The video is as wide as it can be while its controls still fit in the window.
    <div className="mx-auto grid gap-x-10 gap-y-3 pt-1 lg:max-w-[max(56rem,calc((100svh-13rem)*1.7778+24.5rem))] lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr]">
      <section
        ref={box}
        aria-label="The bug"
        onClick={releaseFocus}
        className="flex min-w-0 flex-col bg-background lg:row-span-2 [&:fullscreen]:p-4"
      >
        <div className={`frame relative ${full ? "min-h-0 flex-1" : ""}`}>
          <video
            ref={ref}
            muted={!sound}
            playsInline
            preload="auto"
            onClick={toggle}
            onPlay={() => {
              setPlaying(true);
              setEnded(false);
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => setEnded(true)}
            onSeeking={() => setEnded(false)}
            onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
            onLoadedMetadata={(event) => {
              setFailed(false);
              // An iPhone shows nothing before a seek.
              if (event.currentTarget.currentTime === 0) event.currentTarget.currentTime = 0.001;
            }}
            onError={() => setFailed(true)}
            className={`block w-full cursor-pointer object-contain ${full ? "h-full" : "aspect-video"}`}
          />
          {failed && (
            <div
              role="alert"
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background p-4 text-center"
            >
              <p className="text-lg font-bold">This video did not load</p>
              <button type="button" className="btn btn-secondary" onClick={() => retryVideo(ref.current!, video)}>
                Try again
              </button>
            </div>
          )}
        </div>
        {/* One height for short and long names, so the list below does not jump while it plays. */}
        <div className="mt-2 flex min-h-16 items-center gap-1 lg:min-h-22">
          <div className="min-w-0 flex-1 [&_p]:line-clamp-2">
            <Controls
              segments={segments}
              index={index}
              playing={playing}
              ended={ended}
              toggle={toggle}
              disabled={failed}
            />
          </div>
          <SoundButton on={sound} label="Sound" onClick={() => setSound(!sound)} className="" />
          <button
            type="button"
            aria-pressed={full}
            aria-label="Full screen"
            onClick={toggleFull}
            className="-mr-2.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5.5 fill-none stroke-current stroke-2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path
                d={
                  full
                    ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
                    : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
                }
              />
            </svg>
          </button>
        </div>
        <div className="pt-1">
          <Bars segments={segments} index={index} time={time} seek={seek} />
        </div>
      </section>
      {/* On a phone the one thing to do stays in sight, under the steps. */}
      <div className="max-lg:sticky max-lg:bottom-0 max-lg:order-last max-lg:-mx-4 max-lg:bg-background max-lg:px-4 max-lg:py-3 lg:pb-5">
        {action}
      </div>
      {steps.length > 0 && (
        <section aria-label="Steps" onClick={releaseFocus}>
          <h2 className="wide mb-1 text-lg">Steps</h2>
          <ol className="-mx-2">
            {steps.map((step, i) => (
              <li key={step.id}>
                <button
                  type="button"
                  disabled={failed}
                  aria-current={i === reached ? "step" : undefined}
                  onClick={() => seek(segments.findIndex((segment) => segment.step === i))}
                  className="flex min-h-11 w-full cursor-pointer items-start gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-soft aria-[current]:font-bold"
                >
                  <StepMark number={i + 1} reached={i <= reached} />
                  <span className="min-w-0 wrap-anywhere">{step.label || `Step ${i + 1}`}</span>
                  <span className="ml-auto text-sm leading-6 font-normal text-muted">{formatTime(step.t)}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
