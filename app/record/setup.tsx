import { useState } from "react";
import { LIMIT } from "@/lib/steps";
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
  /** The video in small. */
  children: React.ReactNode;
}) {
  const [quiet, setQuiet] = useState(false);
  return (
    <section aria-label="Before you record" className={css.panel}>
      <h2>Before you start</h2>
      <Row label="Camera" input={cam} hint="You, in the corner" />
      <Row
        label="Microphone"
        input={mic}
        hint={mic.stream && quiet ? "No sound yet. Say something." : mic.stream ? "Say something to test it" : "Your voice"}
      />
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
        <small>
          Up to {LIMIT / 60} minutes. Nobody sees it until you share it.
        </small>
      </div>
    </section>
  );
}

function Row({ label, input, hint }: { label: string; input: MediaInput; hint: string }) {
  return (
    <div className={line.line}>
      <button type="button" role="switch" aria-label={label} aria-checked={input.on} onClick={input.toggle} className={css.row}>
        <span>
          <b>{label}</b>
          <span role={input.problem || input.note ? "alert" : undefined}>
            {input.problem ?? input.note ?? (input.on && !input.stream ? "Allow it in your browser" : hint)}
          </span>
        </span>
        <i aria-hidden="true" />
      </button>
      <Devices label={label} input={input} />
    </div>
  );
}
