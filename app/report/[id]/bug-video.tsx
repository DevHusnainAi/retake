"use client";

import { useEffect, useRef, useState } from "react";
import { StepMark } from "@/app/marks";
import type { Reply } from "@/lib/story";
import { retryVideo, showVideo } from "@/lib/show-video";
import { formatTime } from "@/lib/steps";
import { pairSteps } from "@/lib/sync";
import type { Playable } from "@/lib/types";
import { usePlayerHandle, type PlayerHandle } from "@/lib/use-player-handle";
import { usePlayerKeys } from "@/lib/use-player-keys";
import { Bars, Clock, Controls, releaseFocus, SoundButton, VideoFailed } from "./controls";
import { ReplyMarks } from "./reply-marks";

/** iPhones can only show the video itself in full screen. */
type AppleVideo = HTMLVideoElement & { webkitEnterFullscreen?(): void };

/** The bug on its own, before there is a retake to compare it with. */
export function BugVideo({
  recording,
  next,
  story,
  handle,
  replies,
}: {
  recording: Playable;
  /** What to do next, below the video. */
  next: React.ReactNode;
  /** Below that. */
  story: React.ReactNode;
  handle: React.Ref<PlayerHandle>;
  /** Marked on the timeline. */
  replies: Reply[];
}) {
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
  /** Someone went to this moment or paused there. Playing on lets go of it. */
  const [chosen, setChosen] = useState(false);
  /** Until then the still shows. */
  const [started, setStarted] = useState(false);
  if (!started && time > 0.01) setStarted(true);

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

  const index = Math.max(
    0,
    segments.findLastIndex((segment) => segment.start <= time),
  );
  const reached = segments[index].step ?? -1;

  function toggle() {
    const element = ref.current;
    if (!element || failed) return;
    setChosen(!element.paused);
    if (element.paused)
      element.play().catch(() => {}); // pausing again before it got going
    else element.pause();
  }

  function seek(i: number, t = segments[i].start) {
    ref.current!.currentTime = t + 0.001; // never the frame before it
    setTime(t);
    setChosen(true);
  }

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box.current?.requestFullscreen) box.current.requestFullscreen().catch(console.error);
    else (ref.current as AppleVideo).webkitEnterFullscreen?.();
  }

  usePlayerHandle(handle, { segments, index, time, chosen, playing, toggle, seek });
  usePlayerKeys(toggle, (by) => {
    const next = Math.max(0, index + by);
    if (segments[next]) seek(next);
  });

  return (
    // The video is as wide as it can be while its controls still fit in the window. The two columns
    // are one on a phone: the video, what to do next, the steps, the story.
    <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,max(34rem,calc((100svh-13rem)*1.7778)))_minmax(20rem,1fr)] lg:gap-8">
      <div className="contents lg:block">
        <section
          ref={box}
          aria-label="The bug"
          onClick={releaseFocus}
          className="flex min-w-0 flex-col bg-background [&:fullscreen]:p-4"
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
            {recording.still && !started && !failed && (
              // eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
              <img
                src={recording.still}
                alt=""
                className="still absolute inset-0 size-full object-contain"
              />
            )}
            {failed && <VideoFailed onRetry={() => retryVideo(ref.current!, video)} />}
          </div>
          <div className="bar">
            <Controls
              segments={segments}
              index={index}
              playing={playing}
              ended={ended}
              toggle={toggle}
              disabled={failed}
            />
            <div className="timeline relative">
              <Bars segments={segments} index={index} time={time} seek={seek} />
              <ReplyMarks segments={segments} seek={seek} replies={replies} />
            </div>
            <Clock segments={segments} time={time} />
            <SoundButton on={sound} label="Sound" onClick={() => setSound(!sound)} />
            <button
              type="button"
              aria-pressed={full}
              aria-label="Full screen"
              onClick={toggleFull}
              className="tap -ml-3 flex size-11 shrink-0 items-center justify-center rounded-xl"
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
        </section>
        <div className="order-1">{next}</div>
        <div className="order-3">{story}</div>
      </div>
      <div className="contents lg:block">
        {steps.length > 0 && (
          <section aria-label="Steps" onClick={releaseFocus} className="order-2 mb-8">
            <h2 className="mb-1 font-semibold">Steps</h2>
            <ol className="-mx-2">
              {steps.map((step, i) => (
                <li key={step.id}>
                  <button
                    type="button"
                    disabled={failed}
                    aria-current={i === reached ? "step" : undefined}
                    onClick={() => seek(segments.findIndex((segment) => segment.step === i))}
                    className="tap flex min-h-11 w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left aria-[current]:bg-raised aria-[current]:font-semibold"
                  >
                    <StepMark number={i + 1} reached={i <= reached} />
                    <span className="min-w-0 wrap-anywhere">{step.label || `Step ${i + 1}`}</span>
                    <span className="ml-auto text-sm leading-6 font-normal text-muted">
                      {formatTime(step.t)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
