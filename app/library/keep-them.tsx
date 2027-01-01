import Link from "next/link";
import { useRef } from "react";
import { CreateAccountDialog } from "@/app/account";
import styles from "./keep-them.module.css";

/** For a guest: their videos can go with this browser, and an account keeps them. */
export function KeepThem() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <aside aria-label="Keep your videos" className={styles.keep}>
      <p>
        <b>Keep your videos.</b> They are only in this browser. With an account you can open them anywhere.
      </p>
      <Link href="/sign-in">Sign in</Link>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        Create an account
      </button>
      <CreateAccountDialog ref={dialog} />
    </aside>
  );
}
