"use client";

import { useEffect, useId, useState } from "react";
import { Face } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { MAX_NAME, shownName } from "@/lib/report-rules";
import { smallPhoto } from "@/lib/small-photo";
import { changeProfile } from "./actions";
import styles from "./profile.module.css";
import { useAnswer } from "./use-answer";

/** Who they are for everyone else: a large face and their name, which can both be changed. */
export function Profile({ email, name = "", photo }: { email: string; name?: string; photo?: string | null }) {
  const id = useId();
  const [chosen, setChosen] = useState<{ file: File; url: string } | null>(null);
  const [noPhoto, setNoPhoto] = useState(false);
  const { busy, answer, send, clear } = useAnswer((form) => {
    form.delete("photo");
    if (chosen) form.set("photo", chosen.file);
    return changeProfile(form);
  });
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

  const problem = noPhoto ? "This photo did not open. Try another one." : answer && "error" in answer ? answer.error : null;
  const shown = chosen?.url ?? photo;
  return (
    // Pressed before React is there, the browser sends the form itself. Never in the address.
    <form method="post" aria-label="Profile" className={styles.profile} onSubmit={send} onChange={clear}>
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
          required
          pattern=".*\S.*"
          maxLength={MAX_NAME}
          autoComplete="name"
        />
        <p className={styles.email}>{email}</p>
      </div>
      <div className={styles.save}>
        <button type="submit" className={light.solid} disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </button>
        <p role="status">{!noPhoto && answer && "saved" in answer && "Saved."}</p>
      </div>
      {problem && (
        <p role="alert" className={styles.problem}>
          {problem}
        </p>
      )}
    </form>
  );
}
