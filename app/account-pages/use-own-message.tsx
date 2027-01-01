import { useId, useState } from "react";
import styles from "./account-pages.module.css";

/** What is wrong with a field, in our words and not in the browser's pop-up. */
function words({ validity, type, minLength }: HTMLInputElement) {
  if (validity.typeMismatch) return "That email address does not look right.";
  if (validity.tooShort) return `Use at least ${minLength} characters.`;
  if (type === "email") return "Type your email.";
  if (type === "password") return "Type your password.";
  return "Type a name.";
}

/** For a field: spread `field` on the input and put `said` below it. The first wrong field gets the cursor. */
export function useOwnMessage() {
  const id = useId();
  const [wrong, setWrong] = useState("");
  return {
    field: {
      onInvalid(event: React.InvalidEvent<HTMLInputElement>) {
        event.preventDefault();
        const input = event.currentTarget;
        setWrong(words(input));
        if (input.form?.querySelector("input:invalid") === input) input.focus();
      },
      onInput: () => setWrong(""),
      ...(wrong && { "aria-invalid": true, "aria-describedby": id }),
    },
    said: (
      <p role="alert" id={id} className={`${styles.bad} ${styles.under}`}>
        {wrong}
      </p>
    ),
  };
}
