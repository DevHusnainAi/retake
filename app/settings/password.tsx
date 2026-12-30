"use client";

import { useState } from "react";
import { changePassword } from "./actions";
import { SettingsForm } from "./form";
import { MAX_PASSWORD, MIN_PASSWORD } from "./password-rules";

export function PasswordForm({ email }: { email: string }) {
  const [shown, setShown] = useState(false);
  const type = shown ? "text" : "password";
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
        <input name="current" type={type} required autoComplete="current-password" className="field mt-1.5 block w-full" />
      </label>
      <label className="font-bold">
        New password
        <input
          name="new"
          type={type}
          required
          minLength={MIN_PASSWORD}
          maxLength={MAX_PASSWORD}
          autoComplete="new-password"
          className="field mt-1.5 block w-full"
        />
        <span className="mt-1.5 block text-sm font-normal text-muted">At least {MIN_PASSWORD} characters.</span>
      </label>
      {/* There is no way back from a typo in a new password. */}
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={shown}
          onChange={(event) => setShown(event.target.checked)}
          className="size-5 accent-ink"
        />
        Show passwords
      </label>
    </SettingsForm>
  );
}
