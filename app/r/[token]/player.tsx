"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Cut } from "@/lib/cut";
import { retryVideo, showVideo } from "@/lib/show-video";
import type { Segment } from "@/lib/sync";
import type { Playable } from "@/lib/types";
import { usePlayerKeys } from "@/lib/use-player-keys";
import { Failed, Floats, Start } from "./over-video";
import { PlayBar, SKIP } from "./play-bar";
import { StepRow } from "./step-row";
import { useFull } from "./use-full";
import type { Placed } from "./watch";
import css from "./watch.module.css";

export type PlayerRef = { play(): void; pause(): void; seek(time: number): void; time(): number };

/** iPhones can only show the video itself in full screen. */
type AppleVideo = HTMLVideoElement & { webkitEnterFullscreen?(): void };

export function Player({
  ref,
  video: { video, still, duration },
  segments,
  cam,
  marks = [],
  burst = false,
  onNow,
  isSample = false,
  withSteps = false,
  cut,
  note,
}: {
  ref?: React.Ref<PlayerRef>;
  video: Playable;
  segments: Segment[];
  /** A webcam that is not part of the picture yet. */
  cam?: { url: string; offset: number } | null;
  marks?: Placed[];
  /** Someone here just reacted, so it floats up also while the video is paused. */
  burst?: boolean;
  onNow?(time: number): void;
  /** On the home page: silent, again and again, and the keys belong to the page. */
  isSample?: boolean;
  /** Shows the steps below it, to go to one. */
  withSteps?: boolean;
  /** Plays only this part, and the line to change it has the place of the timeline. */
  cut?: Cut & { line(time: number, seek: (time: number) => void): React.ReactNode };
  /** A line in the bar, under the timeline. */
  note?: React.ReactNode;
}) {
  const from = cut?.from ?? 0;
  const to = cut?.to ?? duration;
  // Kept, so a page refresh that brings a new address does not restart the video.
  const [source] = useState(video);
  const box = useRef<HTMLElement>(null);
  const element = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  /** Its first picture is there. Until then the still stays, also after a press on play. */
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sound, setSound] = useState(!isSample);
  const [waiting, setWaiting] = useState(false);
  /** Width by height of the picture. */
  const [shape, setShape] = useState(16 / 9);
  const ended = time >= to - 0.05;

  useEffect(() => showVideo(element.current!, source), [source]);

  /** The webcam goes where the screen is. */
  const camera = useRef<HTMLVideoElement>(null);
  function follow() {
    const el = element.current;
    if (!el || !camera.current || !cam) return;
    camera.current.currentTime = Math.max(0, el.currentTime - cam.offset);
    camera.current.playbackRate = el.playbackRate;
    if (el.paused) camera.current.pause();
    else void camera.current.play().catch(() => {});
  }

  function moved(at: number) {
    // What is cut off is never played. A hair before it, or its first picture would show.
    if (cut && at >= to && !element.current!.paused) {
      element.current!.pause();
      element.current!.currentTime = at = to - 0.01;
    }
    setTime(at);
    onNow?.(Math.floor(at * 4) / 4);
  }

  // timeupdate only fires four times a second, too rough for a bar that fills.
  const tick = useRef(() => {});
  useEffect(() => {
    tick.current = () => {
      if (!element.current) return;
      moved(element.current.currentTime);
    };
  });
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function next() {
      tick.current();
      frame = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function toggle() {
    const el = element.current!;
    if (failed) return;
    if (cut && el.paused && (ended || time < from)) seek(from);
    if (el.paused) el.play().catch(() => {}); // pausing again before it got going
    else el.pause();
  }

  function seek(at: number) {
    const to = Math.max(0, Math.min(duration, at));
    element.current!.currentTime = to;
    setStarted(true);
    moved(to);
  }

  const [full, toggleFull] = useFull(box, playing, () => (element.current as AppleVideo).webkitEnterFullscreen?.());

  useImperativeHandle(ref, () => ({
    play: () => void element.current?.play().catch(() => {}),
    pause: () => element.current?.pause(),
    seek,
    time: () => element.current?.currentTime ?? 0,
  }));
  // Only what is played has a place on the timeline.
  const played = segments.flatMap((segment) => {
    const start = Math.max(from, segment.start);
    const length = Math.min(to, segment.start + segment.length) - start;
    return length > 0 ? [{ ...segment, start: start - from, length }] : [];
  });
  usePlayerKeys(toggle, (by) => seek(Math.max(from, Math.min(to, time + by * SKIP))), !isSample);

  return (
    <section ref={box} aria-label="Video" className={css.player}>
      <div className={css.screen}>
        <div className={css.frame} data-paused={(!started && !playing && !failed) || undefined}>
          <video
            ref={element}
            muted={!sound}
            loop={isSample}
            playsInline
            // The sample is far down the home page: its video waits until it is reached.
            preload={isSample ? "none" : "auto"}
            onClick={toggle}
            onPlay={() => {
              setPlaying(true);
              setStarted(true);
              follow();
            }}
            onWaiting={() => setWaiting(true)}
            onPlaying={() => setWaiting(false)}
            onPause={() => {
              setPlaying(false);
              follow();
            }}
            onTimeUpdate={(event) => moved(event.currentTarget.currentTime)}
            onSeeking={follow}
            onRateChange={follow}
            onLoadedData={() => {
              setLoaded(true);
              setFailed(false);
            }}
            onLoadedMetadata={(event) => {
              const { videoWidth, videoHeight } = event.currentTarget;
              if (videoWidth && videoHeight) setShape(videoWidth / videoHeight);
              // An iPhone shows nothing before a seek.
              if (event.currentTarget.currentTime === 0) event.currentTarget.currentTime = from + 0.001;
            }}
            onError={() => setFailed(true)}
          />
          {cam && (
            <div className={css.picture} style={{ "--shape": shape } as React.CSSProperties}>
              <div>
                <video ref={camera} src={cam.url} muted playsInline preload="auto" aria-hidden="true" className={css.camera} />
              </div>
            </div>
          )}
          {still && !(started && loaded) && !failed && (
            // eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
            <img src={still} alt="" />
          )}
          {!started && !failed && <Start duration={to - from} onStart={toggle} />}
          <Floats marks={marks} time={time} on={playing || burst} />
          {failed && <Failed onRetry={() => retryVideo(element.current!, source)} />}
        </div>
      </div>

      <PlayBar
        segments={played}
        duration={to - from}
        time={Math.max(0, time - from)}
        playing={playing}
        ended={ended}
        waiting={waiting}
        failed={failed}
        marks={marks}
        sound={sound}
        full={full}
        // Cutting is for the page, not for full screen.
        line={full ? undefined : cut?.line(time, seek)}
        onToggle={toggle}
        onSeek={(at) => seek(from + at)}
        onSpeed={(speed) => (element.current!.playbackRate = speed)}
        onSound={() => setSound(!sound)}
        onFull={toggleFull}
        note={note}
      />
      {withSteps && (
        <StepRow
          segments={segments}
          index={Math.max(0, segments.findLastIndex(({ start }) => start <= time))}
          disabled={failed}
          // A hair later, or rounding shows the end of the step before it.
          onStep={(i) => seek(segments[i].start + 0.001)}
        />
      )}
    </section>
  );
}
