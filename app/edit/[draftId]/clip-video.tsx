import { useRef, useState } from "react";
import { CAM } from "@/lib/steps";
import type { Clip } from "./clip";

/** The recording with the webcam in its corner, as the finished video will look. */
export function ClipVideo({
  clip,
  isRetake,
  video,
  onToggle,
  onTime,
  onSeeking,
  onPlaying,
}: {
  clip: Clip;
  isRetake: boolean;
  video: React.RefObject<HTMLVideoElement | null>;
  onToggle(): void;
  onTime(time: number): void;
  onSeeking(): void;
  onPlaying(playing: boolean): void;
}) {
  const [ratio, setRatio] = useState(16 / 9);
  const camVideo = useRef<HTMLVideoElement>(null);

  function syncCam() {
    if (!video.current || !camVideo.current || !clip.cam) return;
    camVideo.current.currentTime = Math.max(0, video.current.currentTime - clip.cam.offset);
  }

  return (
    <div className={`frame flex justify-center ${isRetake ? "after" : ""}`}>
      <div className="relative w-full" style={{ aspectRatio: ratio, maxWidth: `calc(64vh * ${ratio})` }}>
        <video
          ref={video}
          src={clip.screenUrl}
          playsInline
          preload="auto"
          aria-label="Your recording"
          className="size-full cursor-pointer"
          onClick={onToggle}
          onLoadedMetadata={(e) =>
            setRatio(e.currentTarget.videoWidth / e.currentTarget.videoHeight || 16 / 9)
          }
          // Also covers media keys and other controls that are not ours.
          onTimeUpdate={(e) => onTime(e.currentTarget.currentTime)}
          onSeeking={(e) => {
            onTime(e.currentTarget.currentTime);
            onSeeking();
            syncCam();
          }}
          onPlay={() => {
            onPlaying(true);
            syncCam();
            void camVideo.current?.play();
          }}
          onPause={() => {
            onPlaying(false);
            camVideo.current?.pause();
            syncCam();
          }}
        />
        {clip.cam && (
          <video
            ref={camVideo}
            src={clip.cam.url}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full object-cover"
            style={{
              height: `${CAM.size * 100}%`,
              aspectRatio: 1,
              bottom: `${CAM.margin * 100}%`,
              left: `${(CAM.margin * 100) / ratio}%`,
            }}
          />
        )}
      </div>
    </div>
  );
}
