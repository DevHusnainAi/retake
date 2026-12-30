import Link from "next/link";
import { useRef } from "react";
import { CreateAccountDialog } from "@/app/account";
import { AccountButton } from "@/app/account-button";
import { Icon } from "@/app/icons";
import { Initial } from "@/app/marks";
import styles from "./library.module.css";

/** Who is here, at the end of the sidebar. */
export const Me = ({ email }: { email?: string }) => (
  <section aria-label="Account" className={styles.account}>
    {email ? (
      <Link href="/settings" aria-label={`${email}, Settings`} title={email} className={styles.me}>
        <span className={styles.letter}>
          <Initial name={email} />
        </span>
        <span className={styles.meWords}>
          {/* Too long for one line, it goes on in a second one at the @. */}
          <span className="line-clamp-2 text-sm leading-4.5 font-medium wrap-anywhere">
            {email.slice(0, email.lastIndexOf("@"))}
            <wbr />
            {email.slice(email.lastIndexOf("@"))}
          </span>
          <span className="block text-[13px] text-muted">Settings</span>
        </span>
        <Icon name="settings" className={styles.gear} />
      </Link>
    ) : (
      <Guest />
    )}
  </section>
);

function Guest() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className={styles.guest}>
        <p>Your bugs are only in this browser.</p>
        <button type="button" className="btn btn-secondary min-h-10" onClick={() => dialog.current?.showModal()}>
          Create an account
        </button>
        <Link href="/sign-in" className="btn min-h-10 text-muted hover:text-ink">
          Sign in
        </Link>
      </div>
      <CreateAccountDialog ref={dialog} />
      <div className={styles.guestOnPhone}>
        <AccountButton user={{}} />
      </div>
    </>
  );
}
