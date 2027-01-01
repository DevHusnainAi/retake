"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useTransition } from "react";
import { shownName } from "@/lib/report-rules";
import type { User } from "@/lib/supabase/server";
import { useSignOut } from "./account";
import css from "./account-button.module.css";
import { Icon } from "./icons";
import { Face } from "./light/frame";
import { Line, Menu, ROW, ROW_RED } from "./menu";

/** The end of the top bar: who is here, and what they can do about it. */
export function AccountButton({
  user,
  name,
  photo,
  onSky = false,
}: {
  user: Pick<User, "email"> | null;
  /** The one they chose, if they did. */
  name?: string;
  photo?: string | null;
  /** In the glass bar of the shell, with the name beside the face. */
  onSky?: boolean;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const close = () => menu.current?.hidePopover();
  const email = user?.email;
  const shown = email && shownName(email, name);
  const face = shown ? (
    <Face name={shown} photo={photo} />
  ) : (
    <span className={css.nobody}>
      <Icon name="person" className="size-4.5" />
    </span>
  );

  return (
    <Menu
      ref={menu}
      id="account"
      label={onSky && shown ? `${shown}, Account` : "Account"}
      button={onSky ? css.onSky : css.button}
      picture={
        <>
          {face}
          {onSky && shown && (
            <span dir="auto" className={css.name}>
              {shown}
            </span>
          )}
        </>
      }
    >
      {shown ? (
        <>
          <div className={css.who}>
            {face}
            <div>
              <p dir="auto">{shown}</p>
              <p title={email}>{email}</p>
            </div>
          </div>
          <Link href="/" className={ROW} onClick={close}>
            <Icon name="videos" />
            Your videos
          </Link>
          <Link href="/settings" className={ROW} onClick={close}>
            <Icon name="settings" />
            Settings
          </Link>
          <Line />
          <SignOutRow />
        </>
      ) : (
        // Someone who never gave an email loses their videos when they sign out, so they cannot.
        <Link href={`/sign-in?next=${path}${user ? "&new=1" : ""}`} className={ROW} onClick={close}>
          <Icon name="person" />
          {user ? "Keep your videos" : "Sign in"}
        </Link>
      )}
    </Menu>
  );
}

function SignOutRow() {
  const { signOut, problem } = useSignOut();
  const [busy, start] = useTransition();
  return (
    <>
      <button type="button" className={ROW_RED} disabled={busy} onClick={() => start(signOut)}>
        <Icon name="signOut" />
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {problem && (
        <p role="alert" className={css.problem}>
          {problem}
        </p>
      )}
    </>
  );
}
