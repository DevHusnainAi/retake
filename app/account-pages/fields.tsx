"use client";

import { useId, useState } from "react";
import { Icon } from "@/app/icons";
import { MIN_PASSWORD } from "@/app/settings/password-rules";
import styles from "./account-pages.module.css";
import { useWrong } from "./says";
import { useOwnMessage } from "./use-own-message";

/** What was typed, for the next of these pages. Only in this tab, and never in the address. Never set on the server. */
let email = "";

export const EmailField = () => (
  // "username", because that is what a password manager keeps with the password.
  <TextField label="Email" name="email" type="email" autoComplete="username" defaultValue={email} onChange={(event) => (email = event.target.value)} />
);

/** A line to fill in, with its name above it. */
export function TextField({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  const id = useId();
  const wrong = useWrong(input.name);
  const own = useOwnMessage();
  return (
    <div>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input {...input} id={id} required className={styles.input} {...wrong} {...own.field} />
      {own.said}
    </div>
  );
}

export function PasswordField({
  label,
  beside,
  isNew = false,
  ...input
}: {
  label: string;
  /** At the end of the row with the label. */
  beside?: React.ReactNode;
  /** It is being chosen now: below it is how long it is, with a mark when that is enough. */
  isNew?: boolean;
} & React.ComponentProps<"input">) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [length, setLength] = useState(0);
  const wrong = useWrong(input.name, isNew ? `${id}-hint` : undefined);
  const own = useOwnMessage();
  const enough = length >= MIN_PASSWORD;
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
          onChange={(event) => setLength(event.target.value.length)}
          className={styles.input}
          {...wrong}
          {...own.field}
        />
        <button type="button" aria-label={shown ? "Hide password" : "Show password"} className={styles.eye} onClick={() => setShown(!shown)}>
          <Icon name={shown ? "hide" : "show"} />
        </button>
      </div>
      {own.said}
      {isNew && (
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
          {length === 0 ? `At least ${MIN_PASSWORD} characters` : enough ? `${length} characters` : `${length} of ${MIN_PASSWORD} characters`}
        </p>
      )}
    </div>
  );
}
