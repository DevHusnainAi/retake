"use client";

import { useState } from "react";
import { changePassword } from "./actions";
import { SettingsForm } from "./form";
import { NewPassword, ShowPasswords } from "./password-fields";

export function PasswordForm({ email }: { email: string }) {
  const [shown, setShown] = useState(false);
  return (
    <SettingsForm
      name="Password"
      action={changePassword}
      label="Change password"
      done="Password changed. Your other devices are signed out within an hour."
      empties
    >
      {/* Tells a password manager which account this is. */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <label className="font-bold">
        Current password
        <input
          name="current"
          type={shown ? "text" : "password"}
          required
          autoComplete="current-password"
          className="field mt-1.5 block w-full"
        />
      </label>
      <NewPassword shown={shown} />
      <ShowPasswords label="Show passwords" shown={shown} onChange={setShown} />
    </SettingsForm>
  );
}
