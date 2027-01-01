import Link from "next/link";
import { useRef } from "react";
import { CreateAccountDialog } from "@/app/account";
import { AccountButton } from "@/app/account-button";
import { AccountRows } from "@/app/account-rows";
import { Icon } from "@/app/icons";
import { Initial } from "@/app/marks";
import { Menu } from "@/app/menu";
import styles from "./library.module.css";

/** Who is here, at the end of the sidebar. */
export const Me = ({ email, name }: { email?: string; name?: string }) => (
  <section aria-label="Account" className={styles.account}>
    {email ? (
      <AccountMenu email={email} name={name} />
    ) : (
      <Guest />
    )}
  </section>
);

/** Without a name while that is on its way. Its place is kept. */
function AccountMenu({ email, name }: { email: string; name?: string }) {
  const menu = useRef<HTMLDivElement>(null);
  return (
    <Menu
      ref={menu}
      id="account"
      label={`${name ?? ""} ${email}, Account`.trim()}
      button={styles.me}
      className="w-60"
      picture={
        <>
          <span className={styles.letter}>{name && <Initial name={name} />}</span>
          <span className={styles.meWords}>
            <span dir="auto" className="block h-5 truncate text-left text-sm leading-5 font-medium">
              {name}
            </span>
            <span className="block truncate text-[13px] leading-4.5 text-muted">{email}</span>
          </span>
          <Icon name="choose" className="size-4" />
        </>
      }
    >
      <AccountRows email={email} name={name} onClose={() => menu.current?.hidePopover()} />
    </Menu>
  );
}

function Guest() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className={styles.guest}>
        <p>Your videos are only in this browser.</p>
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
