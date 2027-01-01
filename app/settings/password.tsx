"use client";

import { AnswerForm } from "@/app/account-pages/answer-form";
import { PasswordField } from "@/app/account-pages/fields";
import { changePassword } from "./actions";
import { MAX_PASSWORD, MIN_PASSWORD } from "./password-rules";

export const PasswordForm = ({ email }: { email: string }) => (
  <AnswerForm
    name="Password"
    action={changePassword}
    label="Change password"
    busyLabel="Saving…"
    done="Password changed. Your other devices are signed out within an hour."
    empties
  >
    {/* Tells a password manager which account this is. */}
    <input type="email" autoComplete="username" value={email} readOnly hidden />
    <PasswordField name="current" label="Current password" autoComplete="current-password" />
    <PasswordField
      name="new"
      label="New password"
      autoComplete="new-password"
      minLength={MIN_PASSWORD}
      maxLength={MAX_PASSWORD}
      hint={`At least ${MIN_PASSWORD} characters`}
    />
  </AnswerForm>
);
