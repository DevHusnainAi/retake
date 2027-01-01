import { useState } from "react";
import { LIMIT } from "@/lib/steps";
import { CamPreview, MicLevel, Switch, type MediaInput } from "./inputs";

/** Before recording: what is going to happen, and the button that starts it. */
export function Setup({
  title,
  picking,
  notice,
  mic,
  cam,
  onStart,
}: {
  /** Of the bug, for a retake. */
  title?: string;
  picking: boolean;
  notice: string | null;
  mic: MediaInput;
  cam: MediaInput;
  onStart(): void;
}) {
  const [quiet, setQuiet] = useState(false);
  return (
    <section aria-label="Recorder" className="w-full max-w-md">
      <h1 className="title">{title !== undefined ? "Record the retake" : "Record a video"}</h1>
      <p className="mt-2 text-pretty wrap-anywhere text-muted">
        {title !== undefined
          ? `Show “${title}” again, the same way as before.`
          : "Show what goes wrong. Mark the steps while you record, or right after."}
      </p>

      <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-soft">
        <div className="flex min-h-15 items-center justify-between gap-4 px-4">
          <span className="font-semibold">Screen</span>
          <span className="text-right text-sm text-muted">You choose it next.</span>
        </div>
        <Switch
          label="Microphone"
          input={mic}
          note={mic.stream && quiet ? "No sound yet. Say something to test it." : null}
        >
          {mic.stream && <MicLevel stream={mic.stream} onQuiet={setQuiet} />}
        </Switch>
        <Switch label="Camera" input={cam}>
          {cam.stream && (
            <span className="block size-11 overflow-hidden rounded-full">
              <CamPreview stream={cam.stream} />
            </span>
          )}
        </Switch>
      </div>

      {notice && (
        <p role="alert" className="mt-4 font-semibold text-pretty">
          {notice}
        </p>
      )}
      <button type="button" className="btn btn-primary btn-big mt-4 w-full" disabled={picking} onClick={onStart}>
        {picking ? "Waiting for your screen…" : "Choose a screen and record"}
      </button>
      <p className="mt-3 text-center text-sm text-muted">
        Up to {LIMIT / 60} minutes. Uploaded only when you save it.
      </p>
    </section>
  );
}
