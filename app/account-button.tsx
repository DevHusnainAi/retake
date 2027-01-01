"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { shownName } from "@/lib/report-rules";
import type { User } from "@/lib/supabase/server";
import { CreateAccountDialog } from "./account";
import { AccountRows } from "./account-rows";
import { Icon } from "./icons";
import { Initial } from "./marks";
import { Menu, ROW } from "./menu";

/** The end of the top bar: who is here, and what they can do about it. */
export function AccountButton({ user, name }: { user: Pick<User, "email"> | null; name?: string }) {
  const menu = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const close = () => menu.current?.hidePopover();

  return (
    <>
      <Menu
        ref={menu}
        id="account"
        label="Account"
        className="w-60"
        picture={
          <span className="grid size-8 place-items-center rounded-full border border-strong bg-raised text-xs font-semibold">
            {user?.email ? <Initial name={shownName(user.email, name)} /> : <Icon name="person" className="size-4" />}
          </span>
        }
      >
        {user?.email ? (
          <AccountRows email={user.email} name={name} onClose={close}>
            <Link href="/" className={ROW} onClick={close}>
              <Icon name="recorded" className="size-4.5" />
              Your videos
            </Link>
          </AccountRows>
        ) : (
          <>
            {user && (
              <p className="px-3 py-2 text-sm text-pretty text-muted">
                Your videos are only in this browser. With an account you can open them anywhere.
              </p>
            )}
            {user ? (
              <button
                type="button"
                className={ROW}
                onClick={() => {
                  close();
                  dialog.current?.showModal();
                }}
              >
                Create an account
              </button>
            ) : (
              <Link href={`/sign-in?next=${path}&new=1`} className={ROW} onClick={close}>
                Create an account
              </Link>
            )}
            <Link href={`/sign-in?next=${path}`} className={ROW} onClick={close}>
              Sign in
            </Link>
          </>
        )}
      </Menu>
      {user && !user.email && <CreateAccountDialog ref={dialog} />}
    </>
  );
}
