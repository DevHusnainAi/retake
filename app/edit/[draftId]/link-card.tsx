import { useEffect, useRef, useState } from "react";
import { Logo } from "@/app/marks";
import { Icon } from "@/app/icons";
import { camCorner } from "@/app/record/cam-corner";
import { stepsIn, type Cut } from "@/lib/cut";
import { stillTime } from "@/lib/still-rules";
import type { Step } from "@/lib/types";
import type { Clip } from "./clip";
import css from "./link-card.module.css";

/** The shape of the real picture, see app/preview/frame.tsx. */
const SHAPE = 1200 / 630;

/** The link as it will look in a chat. The real one is drawn by app/preview/video.tsx, with the same moment of the video. */
export function LinkCard({ clip, cut, steps, title, name }: { clip: Clip; cut?: Cut; steps: Step[]; title: string; name: string }) {
  const [ratio, setRatio] = useState(16 / 9);
  const { from, to } = cut ?? { from: 0, to: clip.duration };
  const at = from + stillTime(stepsIn(steps, { from, to }), to - from);
  const screen = useRef<HTMLVideoElement>(null);
  const camera = useRef<HTMLVideoElement>(null);
  const camOffset = clip.cam?.offset ?? 0;
  useEffect(() => {
    screen.current!.currentTime = at;
    if (camera.current) camera.current.currentTime = Math.max(0, at - camOffset);
  }, [at, camOffset]);
  return (
    <figure className={css.card}>
      <figcaption>Your link in a chat</figcaption>
      <div className={css.message}>
        <div className={css.picture} aria-hidden="true">
          <div style={{ width: `${Math.max(1, ratio / SHAPE) * 100}%`, aspectRatio: ratio }}>
            <video
              ref={screen}
              src={clip.screenUrl}
              muted
              playsInline
              preload="auto"
              onLoadedMetadata={({ currentTarget: video }) => {
                setRatio(video.videoWidth / video.videoHeight || 16 / 9);
              }}
            />
            {clip.cam && (
              <video
                ref={camera}
                src={clip.cam.url}
                muted
                playsInline
                preload="auto"
                className={css.camera}
                style={camCorner(ratio)}
              />
            )}
          </div>
          <span className={css.play}>
            <Icon name="play" className="size-3.5" />
          </span>
          {name && <span className={css.name}>From {name}</span>}
          <span className={css.logo}>
            <Logo /> Retake
          </span>
        </div>
        <b>{title}</b>
        <p>Watch the video and leave a comment. No account needed.</p>
      </div>
    </figure>
  );
}
