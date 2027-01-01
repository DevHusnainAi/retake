"use client";

import { useId, useState } from "react";
import { MIN_PASSWORD } from "@/app/settings/password-rules";
import styles from "./account-pages.module.css";

export const EmailField = () => <TextField label="Email" name="email" type="email" autoComplete="email" />;

/** A line to fill in, with its name above it. */
export function TextField({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input {...input} id={id} required className={styles.input} />
    </div>
  );
}

export function PasswordField({
  label,
  beside,
  hint,
  ...input
}: {
  label: string;
  /** At the end of the row with the label. */
  beside?: React.ReactNode;
  /** For a password that is being chosen now. It gets a mark when the password is long enough. */
  hint?: string;
} & React.ComponentProps<"input">) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [enough, setEnough] = useState(false);
  return (
    <div>
      <div className={styles.row}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {beside}
      </div>
      <div className={styles.field}>
        <input
          {...input}
          id={id}
          type={shown ? "text" : "password"}
          required
          aria-describedby={hint && `${id}-hint`}
          onChange={(event) => setEnough(event.target.value.length >= MIN_PASSWORD)}
          className={styles.input}
        />
        <button
          type="button"
          aria-label={shown ? "Hide password" : "Show password"}
          className={styles.show}
          onClick={() => setShown(!shown)}
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className={`${styles.hint} ${enough ? styles.enough : ""}`}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="#12794a"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m3 8.500 3.500 3.500L13 4.500" />
          </svg>
          {hint}
        </p>
      )}
    </div>
  );
}
