import { useState } from "react";
import { LIMIT } from "@/lib/steps";
import type { MediaInput } from "./use-media-input";
import css from "./record.module.css";
import { Wave } from "./wave";

/** The card beside the stage: what goes into the video, and the button that starts it. */
export function Setup({
  picking,
  notice,
  mic,
  cam,
  until,
  onStart,
  children,
}: {
  picking: boolean;
  notice: string | null;
  mic: MediaInput;
  cam: MediaInput;
  /** Nobody sees the video before they do this. */
  until: "share" | "save";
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
        {notice && <p role="alert">{notice}</p>}
        <button type="button" className={css.record} disabled={picking} onClick={onStart}>
          <span />
          {picking ? "Waiting for your screen…" : "Choose a screen"}
        </button>
        <small>
          Up to {LIMIT / 60} minutes. Nobody sees it until you {until} it.
        </small>
      </div>
    </section>
  );
}

function Row({ label, input, hint }: { label: string; input: MediaInput; hint: string }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={input.on} onClick={input.toggle} className={css.row}>
      <span>
        <b>{label}</b>
        <span role={input.problem ? "alert" : undefined}>
          {input.problem ?? (input.on && !input.stream ? "Allow it in your browser" : hint)}
        </span>
      </span>
      <i aria-hidden="true" />
    </button>
  );
}
