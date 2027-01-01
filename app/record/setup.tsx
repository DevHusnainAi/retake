import { useState } from "react";
import { Devices } from "./devices";
import line from "./devices.module.css";
import type { MediaInput } from "./use-media-input";
import css from "./record.module.css";
import { Wave } from "./wave";

/** The card beside the stage: what goes into the video, and the button that starts it. */
export function Setup({
  picking,
  notice,
  blocked,
  mic,
  cam,
  onStart,
  children,
}: {
  picking: boolean;
  notice: string | null;
  /** Nothing can be stored in this browser. */
  blocked: boolean;
  mic: MediaInput;
  cam: MediaInput;
  onStart(): void;
  /** The first video, when it is recorded again. */
  children: React.ReactNode;
}) {
  const [quiet, setQuiet] = useState(false);
  return (
    <section aria-label="Before you record" className={css.panel}>
      <Row label="Camera" input={cam} />
      <Row label="Microphone" input={mic} hint={mic.stream && quiet ? "No sound yet. Say something." : undefined} />
      {mic.stream && (
        <div className={css.level}>
          <Wave stream={mic.stream} onQuiet={setQuiet} />
        </div>
      )}
      {children}
      <div className={css.go}>
        {blocked ? (
          <p role="alert">
            This browser does not let Retake store anything, so a recording would be lost. Leave private browsing, or
            allow this site to store data.
          </p>
        ) : (
          notice && <p role="alert">{notice}</p>
        )}
        {blocked ? (
          <button type="button" className={css.record} onClick={() => location.reload()}>
            Try again
          </button>
        ) : (
          <button type="button" className={css.record} disabled={picking} onClick={onStart}>
            <span />
            {picking ? "Waiting for your screen…" : "Choose a screen"}
          </button>
        )}
        <small>Nobody sees it until you share it.</small>
      </div>
    </section>
  );
}

function Row({ label, input, hint }: { label: string; input: MediaInput; hint?: string }) {
  /** Only what they need to know. */
  const says = input.problem ?? input.note ?? (input.on && !input.stream ? "Allow it in your browser" : hint);
  return (
    <div className={line.line}>
      <button type="button" role="switch" aria-label={label} aria-checked={input.on} onClick={input.toggle} className={css.row}>
        <span>
          <b>{label}</b>
          {says && <span role={input.problem || input.note ? "alert" : undefined}>{says}</span>}
        </span>
        <i aria-hidden="true" />
      </button>
      <Devices label={label} input={input} />
    </div>
  );
}
