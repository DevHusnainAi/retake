import { CAM, formatTime } from "@/lib/steps";
import { CamPreview } from "./inputs";
import { Count } from "./live";
import type { Phase } from "./use-recorder";

/** The screen that is being recorded, or the time when a preview would only show this page again. */
export function Stage({
  phase,
  preview,
  cam,
  isRetake,
  onCancel,
}: {
  phase: Phase;
  preview: MediaStream | null;
  cam: MediaStream | null;
  isRetake: boolean;
  onCancel(): void;
}) {
  const over =
    phase.name === "countdown" ? (
      <>
        <p className="text-lg">Recording starts in</p>
        <p role="timer" aria-live="assertive">
          <Count left={phase.left} />
        </p>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </>
    ) : phase.name === "finishing" ? (
      <p role="status" className="text-lg">
        Finishing your recording…
      </p>
    ) : (
      !preview &&
      phase.name === "recording" && (
        <p aria-hidden="true" className="text-[clamp(5rem,16vw,11rem)] leading-none font-bold tabular-nums">
          {formatTime(phase.elapsed)}
        </p>
      )
    );

  return (
    <div className={`frame relative ${isRetake ? "after" : ""} ${preview ? "aspect-video" : "h-[min(26rem,50svh)]"}`}>
      {preview && (
        <video
          ref={(video) => {
            if (video && video.srcObject !== preview) video.srcObject = preview;
          }}
          autoPlay
          muted
          playsInline
          aria-label="The screen you are recording"
          className="size-full object-contain"
        />
      )}
      {cam && (
        <div
          className="absolute overflow-hidden rounded-full"
          style={{ height: `${CAM.size * 100}%`, aspectRatio: 1, bottom: `${CAM.margin * 100}%`, left: "1rem" }}
        >
          <CamPreview stream={cam} />
        </div>
      )}
      {over && (
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center gap-2 md:gap-5 text-center ${
            preview ? "bg-background/85" : ""
          }`}
        >
          {over}
        </div>
      )}
    </div>
  );
}
