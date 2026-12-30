"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import styles from "@/app/account-pages/account-pages.module.css";
import { AnswerForm } from "@/app/account-pages/answer-form";
import { PasswordField } from "@/app/account-pages/fields";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/app/settings/password-rules";
import { choosePassword } from "./actions";

/** Another link from an email can open in the same tab. It starts with an empty form. */
function onNewLink() {
  const again = () => location.reload();
  addEventListener("hashchange", again);
  return () => removeEventListener("hashchange", again);
}

/** The code is after the # of the address, which browsers never send, so no log can hold it. */
export function ChoosePassword() {
  const token = useSyncExternalStore(onNewLink, () => location.hash.slice(1), () => null);
  return (
    <>
      {token === "" ? (
        <p role="alert" className={styles.note}>
          This link is not complete. Open it from the email again, or get a new one.
        </p>
      ) : (
        <AnswerForm name="New password" action={choosePassword} label="Save and sign in" busyLabel="Saving…">
          <input type="hidden" name="token" value={token ?? ""} />
          <PasswordField
            name="new"
            label="New password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            maxLength={MAX_PASSWORD}
            hint={`At least ${MIN_PASSWORD} characters.`}
          />
        </AnswerForm>
      )}
      <p className={styles.swap}>
        <Link href="/forgot-password" className={styles.link}>
          Get a new link
        </Link>
      </p>
    </>
  );
}
