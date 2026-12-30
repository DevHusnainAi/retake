import { LIMIT } from "@/lib/steps";
import { MicLevel, Toggle, type MediaInput } from "./inputs";

/** Before recording: what is going to happen, and the button that starts it. */
export function Setup({
  title,
  picking,
  notice,
  onStart,
}: {
  /** Of the bug, for a retake. */
  title?: string;
  picking: boolean;
  notice: string | null;
  onStart(): void;
}) {
  return (
    <>
      <div>
        <h1 className="title">
          {title !== undefined ? "Record the retake" : "Record a bug"}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-balance wrap-anywhere text-muted">
          {title !== undefined
            ? `Do the same steps again for “${title}”.`
            : "Show what goes wrong. Mark the steps while you record, or right after."}
        </p>
      </div>
      <button
        type="button"
        className="btn btn-primary btn-big"
        disabled={picking}
        onClick={onStart}
      >
        {picking ? "Waiting for your screen…" : "Choose a screen and record"}
      </button>
      {notice && (
        <p role="alert" className="max-w-md font-bold text-balance">
          {notice}
        </p>
      )}
    </>
  );
}

export function Inputs({ mic, cam }: { mic: MediaInput; cam: MediaInput }) {
  return (
    <div className="mt-5 flex flex-wrap items-start justify-between gap-x-10 gap-y-3 px-1">
      <Toggle label="Microphone" input={mic}>
        {mic.stream && <MicLevel stream={mic.stream} />}
      </Toggle>
      <Toggle label="Camera" input={cam} />
      <p className="flex min-h-11 items-center text-sm text-muted">
        Up to {LIMIT / 60} minutes. Uploaded only when you save it.
      </p>
    </div>
  );
}
