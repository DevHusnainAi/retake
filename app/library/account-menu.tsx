import Link from "next/link";
import { useRef } from "react";
import { CreateAccount } from "@/app/account";

const ROW = "tap flex min-h-tap w-full items-center gap-2.5 rounded-xl px-3 font-medium";

export function AccountMenu({ email }: { email?: string }) {
  return (
    <section
      aria-label="Account"
      className="mt-8 max-md:order-3 w-full border-t border-line pt-4 text-sm md:mt-auto md:pt-3"
    >
      {email ? (
        <Link href="/settings" className="tap flex min-h-14 flex-col justify-center rounded-xl px-3">
          <span className="truncate text-muted" title={email}>
            {email}
          </span>
          <span className="font-medium">Settings</span>
        </Link>
      ) : (
        <Guest />
      )}
    </section>
  );
}

function Guest() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={ROW} onClick={() => dialog.current?.showModal()}>
        Create an account
      </button>
      <Link href="/sign-in" className={`${ROW} text-muted`}>
        Sign in
      </Link>
      <dialog
        ref={dialog}
        aria-label="Create an account"
        className="pop m-auto w-[min(28rem,calc(100vw-2rem))] p-6 text-base"
      >
        <CreateAccount onClose={() => dialog.current?.close()} />
      </dialog>
    </>
  );
}
