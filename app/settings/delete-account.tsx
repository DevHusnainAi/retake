"use client";

import { useState } from "react";
import type { Contents } from "@/lib/delete-account";
import { deleteAccount } from "./actions";
import { SettingsForm } from "./form";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function DeleteAccount({ bugs, videos, ownWorkspace }: Contents & { ownWorkspace?: string }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
        Delete account
      </button>
    );
  }
  return (
    <SettingsForm
      name="Delete account"
      action={deleteAccount}
      label="Delete for good"
      busyLabel="Deleting…"
      beside={
        <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
          Keep my account
        </button>
      }
    >
      <h3 className="font-bold">This cannot be undone</h3>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-pretty wrap-anywhere">
        {bugs > 0 && (
          <>
            <li>
              Your {count(bugs, "bug")} and {count(videos, "video")} are deleted, with all replies. That
              includes bugs you made in a workspace.
            </li>
            <li>Links to your bugs stop working.</li>
          </>
        )}
        {ownWorkspace && (
          <li>Your workspace “{ownWorkspace}” is deleted. Bugs that other people made in it go back to them.</li>
        )}
        <li>Retakes and replies you added to other people’s bugs stay there, the replies with your name.</li>
        <li>Nobody can sign in with your email and password any more.</li>
      </ul>
      <label className="font-bold">
        Your password
        <input
          name="current"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="field mt-1.5 block w-full"
        />
      </label>
    </SettingsForm>
  );
}
