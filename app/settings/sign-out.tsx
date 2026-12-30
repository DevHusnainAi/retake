"use client";

import { useTransition } from "react";
import { useSignOut } from "@/app/account";

export function SignOut() {
  const { signOut, problem } = useSignOut();
  const [busy, start] = useTransition();
  return (
    <>
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => start(signOut)}>
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {problem && (
        <p role="alert" className="mt-4 font-bold text-pretty">
          {problem}
        </p>
      )}
    </>
  );
}
