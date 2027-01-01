import { useState } from "react";
import { Logo } from "@/app/marks";
import { Icon } from "@/app/icons";
import { camCorner } from "@/app/record/cam-corner";
import { stillTime } from "@/lib/still-rules";
import type { Step } from "@/lib/types";
import type { Clip } from "./clip";
import css from "./link-card.module.css";

/** The shape of the real picture, see app/preview/frame.tsx. */
const SHAPE = 1200 / 630;

/** The link as it will look in a chat. The real one is drawn by app/preview/video.tsx, with the same moment of the video. */
export function LinkCard({ clip, steps, title, name }: { clip: Clip; steps: Step[]; title: string; name: string }) {
  const [ratio, setRatio] = useState(16 / 9);
  const at = stillTime(steps, clip.duration);
  return (
    <figure className={css.card}>
      <figcaption>Your link in a chat</figcaption>
      <div className={css.message}>
        <div className={css.picture} aria-hidden="true">
          <div style={{ width: `${Math.max(1, ratio / SHAPE) * 100}%`, aspectRatio: ratio }}>
            <video
              src={clip.screenUrl}
              muted
              playsInline
              preload="auto"
              onLoadedMetadata={({ currentTarget: video }) => {
                setRatio(video.videoWidth / video.videoHeight || 16 / 9);
                video.currentTime = at;
              }}
            />
            {clip.cam && (
              <video
                src={clip.cam.url}
                muted
                playsInline
                preload="auto"
                className={css.camera}
                style={camCorner(ratio)}
                onLoadedMetadata={({ currentTarget }) => {
                  currentTarget.currentTime = Math.max(0, at - clip.cam!.offset);
                }}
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
