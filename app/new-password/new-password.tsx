"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { SettingsForm } from "@/app/settings/form";
import { NewPassword, ShowPasswords } from "@/app/settings/password-fields";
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
  const [shown, setShown] = useState(false);
  return (
    <>
      {token === "" ? (
        <p role="alert" className="font-bold text-pretty">
          This link is not complete. Open it from the email again, or get a new one.
        </p>
      ) : (
        <SettingsForm
          name="New password"
          action={choosePassword}
          label="Save and sign in"
          primary
        >
          <input type="hidden" name="token" value={token ?? ""} />
          <NewPassword shown={shown} />
          <ShowPasswords label="Show password" shown={shown} onChange={setShown} />
        </SettingsForm>
      )}
      <p className="mt-5 border-t border-line pt-3 text-center">
        <Link href="/forgot-password" className="link">
          Get a new link
        </Link>
      </p>
    </>
  );
}
