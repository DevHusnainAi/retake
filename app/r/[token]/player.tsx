"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { Portrait } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { retryVideo, showVideo } from "@/lib/show-video";
import { formatTime } from "@/lib/steps";
import type { Segment } from "@/lib/sync";
import type { Playable } from "@/lib/types";
import { usePlayerKeys } from "@/lib/use-player-keys";
import { colored, groupMarks, REACTIONS } from "./people";
import type { Placed } from "./watch";
import css from "./watch.module.css";

export type PlayerRef = { play(): void; pause(): void; seek(time: number): void; time(): number };

/** iPhones can only show the video itself in full screen. */
type AppleVideo = HTMLVideoElement & { webkitEnterFullscreen?(): void };

const SPEEDS = [1, 1.25, 1.5, 2];
const SKIP = 5;

export function Player({
  ref,
  video: { video, still, duration },
  segments,
  cam,
  marks = [],
  burst = false,
  onNow,
  isSample = false,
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
}) {
  // Kept, so a page refresh that brings a new address does not restart the video.
  const [source] = useState(video);
  const box = useRef<HTMLElement>(null);
  const element = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sound, setSound] = useState(!isSample);
  const [speed, setSpeed] = useState(1);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [waiting, setWaiting] = useState(false);
  const timeline = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  /** A mark and a little air, in seconds. */
  const groups = groupMarks(marks, (30 / width) * duration);
  const chapter = hover === null ? undefined : segments.findLast(({ start }) => start <= hover);
  const ended = time >= duration - 0.05;
  const share = (at: number) => `${Math.min(100, (at / duration) * 100)}%`;

  useEffect(() => showVideo(element.current!, source), [source]);

  useEffect(() => {
    const watcher = new ResizeObserver(([{ contentRect }]) => setWidth(contentRect.width || 640));
    watcher.observe(timeline.current!);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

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
    if (el.paused) el.play().catch(() => {}); // pausing again before it got going
    else el.pause();
  }

  function seek(at: number) {
    const to = Math.max(0, Math.min(duration, at));
    element.current!.currentTime = to;
    setStarted(true);
    moved(to);
  }

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box.current?.requestFullscreen) box.current.requestFullscreen().catch(console.error);
    else (element.current as AppleVideo).webkitEnterFullscreen?.();
  }

  useImperativeHandle(ref, () => ({
    play: () => void element.current?.play().catch(() => {}),
    pause: () => element.current?.pause(),
    seek,
    time: () => element.current?.currentTime ?? 0,
  }));
  usePlayerKeys(toggle, (by) => seek(time + by * SKIP), !isSample);

  return (
    <section ref={box} aria-label="Video" className={css.player}>
      <div className={css.screen}>
        <div className={css.frame} data-paused={(!playing && !ended && !failed) || undefined}>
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
            onLoadedData={() => setFailed(false)}
            onLoadedMetadata={(event) => {
              // An iPhone shows nothing before a seek.
              if (event.currentTarget.currentTime === 0) event.currentTarget.currentTime = 0.001;
            }}
            onError={() => setFailed(true)}
          />
          {cam && (
            <video ref={camera} src={cam.url} muted playsInline preload="auto" aria-hidden="true" className={css.camera} />
          )}
          {still && !started && !failed && (
            // eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
            <img src={still} alt="" />
          )}
          {!started && !failed && (
            <button type="button" className={css.start} onClick={toggle} aria-label="Play video">
              <Icon name="play" className="size-5" />
              Play <span>{formatTime(duration)}</span>
            </button>
          )}
          <div className={css.floats} aria-hidden="true">
            {playing || burst
              ? marks
                  .filter(({ text, time: at }) => REACTIONS.includes(text) && at !== null && at <= time + 0.1 && time - at < 1.8)
                  .map((mark, i) => (
                    <span key={`${mark.createdAt}-${i}`} style={{ left: `${12 + ((mark.createdAt / 7 + i * 23) % 60)}%` }}>
                      {mark.text}
                    </span>
                  ))
              : null}
          </div>
          {failed && (
            <div role="alert" className={css.failed}>
              <p>The video did not load.</p>
              <button type="button" className={light.quiet} onClick={() => retryVideo(element.current!, source)}>
                Try again
              </button>
            </div>
          )}
        </div>
      </div>

      <div className={css.controls}>
        <button
          type="button"
          className={css.play}
          data-waiting={(waiting && playing) || undefined}
          onClick={toggle}
          disabled={failed}
          aria-label={playing ? "Pause" : ended ? "Play again" : "Play"}
        >
          <Icon name={playing ? "pause" : ended ? "again" : "play"} className="size-5" />
        </button>

        <div
          ref={timeline}
          className={css.timeline}
          onPointerMove={(event) => {
            const { left, width } = event.currentTarget.getBoundingClientRect();
            setHover(Math.max(0, Math.min(1, (event.clientX - left) / width)) * duration);
          }}
          onPointerLeave={() => setHover(null)}
        >
          <div className={css.marks}>
            {groups.map((group) => {
              // A comment says more than a reaction, so it is the one on top.
              const top = group.find((mark) => !REACTIONS.includes(mark.text)) ?? group[0];
              const isEmoji = REACTIONS.includes(top.text);
              const more = group.length - 1;
              const at = group[0].time;
              return (
                <button
                  key={`${top.createdAt}-${top.name}-${top.text}`}
                  type="button"
                  className={isEmoji ? css.emoji : css.mark}
                  style={{ ...colored(top.hue), left: share(at) }}
                  data-past={at <= time || undefined}
                  data-edge={at / duration < 0.2 ? "left" : at / duration > 0.8 ? "right" : undefined}
                  aria-label={`${top.name} at ${formatTime(at)}: ${top.text}${more ? `, and ${more} more` : ""}`}
                  onClick={() => seek(at)}
                >
                  {isEmoji ? top.text : <Portrait {...top} />}
                  {more > 0 && <small>{group.length}</small>}
                  <span className={css.peek}>
                    <b>{top.name}</b>
                    <span>{top.text}</span>
                    {more > 0 && <i>and {more} more here</i>}
                  </span>
                </button>
              );
            })}
          </div>
          <div className={css.track} aria-hidden="true">
            {segments.map(({ start, length }) => (
              <span key={start} style={{ flexGrow: length }}>
                <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, (time - start) / (length || 1)))})` }} />
              </span>
            ))}
          </div>
          <input
            type="range"
            aria-label="Place in the video"
            aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
            min={0}
            max={duration}
            step="any"
            value={Math.min(time, duration)}
            disabled={failed}
            onChange={(event) => seek(event.target.valueAsNumber)}
            onKeyDown={(event) => {
              if (event.key === " ") toggle();
              else if (event.key === "ArrowLeft") seek(time - SKIP);
              else if (event.key === "ArrowRight") seek(time + SKIP);
              else return;
              event.preventDefault();
            }}
          />
          <span className={css.head} style={{ left: share(time) }} aria-hidden="true" />
          {hover !== null && (
            <span className={css.tip} style={{ left: share(hover) }} aria-hidden="true">
              {chapter && chapter.step !== null && <b>{chapter.label}</b>} {formatTime(hover)}
            </span>
          )}
        </div>

        <p className={css.clock}>
          {formatTime(time)} <span>{formatTime(duration)}</span>
        </p>
        <div className={css.tools}>
          <button
            type="button"
            className={css.speed}
            aria-label={`Speed ${speed}×`}
            onClick={() => {
              const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
              element.current!.playbackRate = next;
              setSpeed(next);
            }}
          >
            {speed}×
          </button>
          <button type="button" aria-label="Sound" aria-pressed={sound} onClick={() => setSound(!sound)}>
            <Icon name={sound ? "sound" : "soundOff"} />
          </button>
          <button type="button" aria-label="Full screen" aria-pressed={full} onClick={toggleFull}>
            <Icon name={full ? "leaveFullScreen" : "fullScreen"} />
          </button>
        </div>
      </div>
    </section>
  );
}
