"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import type { Reply } from "@/lib/story";
import { retryVideo, showVideo } from "@/lib/show-video";
import { pairSteps } from "@/lib/sync";
import type { Playable } from "@/lib/types";
import { usePlayerHandle, type PlayerHandle } from "@/lib/use-player-handle";
import { usePlayerKeys } from "@/lib/use-player-keys";
import { Bars, Clock, Controls, releaseFocus, SoundButton, VideoFailed } from "./controls";
import { ReplyMarks } from "./reply-marks";
import { Steps } from "./steps";

/** iPhones can only show the video itself in full screen. */
type AppleVideo = HTMLVideoElement & { webkitEnterFullscreen?(): void };

/** The bug on its own, before there is a retake to compare it with. */
export function BugVideo({
  recording,
  next,
  activity,
  copy,
  handle,
  replies,
}: {
  recording: Playable;
  /** What to do next, below the video. */
  next: React.ReactNode;
  /** Below the steps, in the card beside it. */
  activity: React.ReactNode;
  /** Beside the heading of the steps. */
  copy: React.ReactNode;
  handle: React.Ref<PlayerHandle>;
  /** Marked on the timeline. */
  replies: Reply[];
}) {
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
    <div className="one-video">
      <div className="min-w-0">
        <section
          ref={box}
          aria-label="The first video"
          onClick={releaseFocus}
          className="flex min-w-0 flex-col [&:fullscreen]:bg-background [&:fullscreen]:p-4"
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
              className="tap -ml-3 flex size-tap shrink-0 items-center justify-center rounded-xl"
            >
              <Icon name={full ? "leaveFullScreen" : "fullScreen"} />
            </button>
          </div>
        </section>
        {next}
      </div>
      <div className="panel">
        <Steps segments={segments} index={index} seek={seek} disabled={failed} copy={copy} />
        {activity}
      </div>
    </div>
  );
}
