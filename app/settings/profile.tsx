"use client";

import { useOwnMessage } from "@/app/account-pages/use-own-message";
import { useEffect, useId, useState } from "react";
import { Face } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { say } from "@/app/message";
import { cleanLine } from "@/lib/reply-rules";
import { MAX_NAME, shownName } from "@/lib/report-rules";
import { smallPhoto } from "@/lib/small-photo";
import { changeProfile } from "./actions";
import styles from "./profile.module.css";
import { useAnswer } from "./use-answer";

/** Who they are for everyone else: a large face and their name, which can both be changed. */
export function Profile({ email, name = "", photo }: { email: string; name?: string; photo?: string | null }) {
  const id = useId();
  const [chosen, setChosen] = useState<{ file: File; url: string } | null>(null);
  const [typed, setTyped] = useState(name);
  const [noPhoto, setNoPhoto] = useState(false);
  const { busy, answer, send, clear } = useAnswer(
    (form) => {
      setNoPhoto(false);
      form.delete("photo");
      if (chosen) form.set("photo", chosen.file);
      return changeProfile(form);
    },
    () => {
      setChosen(null);
      say("Saved");
    },
  );
  useEffect(() => () => void (chosen && URL.revokeObjectURL(chosen.url)), [chosen]);

  async function choose(file?: File) {
    if (!file) return;
    try {
      const small = await smallPhoto(file);
      setChosen({ file: small, url: URL.createObjectURL(small) });
      setNoPhoto(false);
    } catch (error) {
      console.error(error);
      setNoPhoto(true);
    }
  }

  const own = useOwnMessage();
  const problem = answer && "error" in answer ? answer.error : noPhoto ? "This photo did not open. Try another one." : null;
  const shown = chosen?.url ?? photo;
  return (
    // Pressed before React is there, the browser sends the form itself. Never in the address.
    <form method="post" noValidate aria-label="Profile" className={styles.profile} onSubmit={send} onChange={clear}>
      <label className={styles.photo}>
        <Face name={shownName(email, name)} photo={shown} />
        <span className={styles.change}>{shown ? "Change photo" : "Add a photo"}</span>
        <input type="file" accept="image/*" aria-label="Your photo" onChange={(event) => choose(event.target.files?.[0])} />
      </label>
      <div className={styles.words}>
        <label htmlFor={id}>Your name</label>
        <input
          id={id}
          name="name"
          dir="auto"
          defaultValue={name}
          onChange={(event) => setTyped(event.target.value)}
          {...own.field}
          required
          pattern=".*\S.*"
          maxLength={MAX_NAME}
          autoComplete="name"
        />
        {own.said}
        <p className={styles.email}>{email}</p>
      </div>
      <button type="submit" className={`${light.solid} ${styles.save}`} data-changed={chosen !== null || cleanLine(typed, MAX_NAME) !== name} disabled={busy}>
        {busy ? "Saving…" : "Save"}
      </button>
      {problem && (
        <p role="alert" className={styles.problem}>
          {problem}
        </p>
      )}
    </form>
  );
}
