import Link from "next/link";
import { useTransition } from "react";
import { shownName } from "@/lib/report-rules";
import { useSignOut } from "./account";
import { Icon } from "./icons";
import { ROW } from "./menu";

/** What is in the menu of someone with an account. */
export function AccountRows({
  email,
  name,
  onClose,
  children,
}: {
  email: string;
  /** The one they chose, if they did. */
  name?: string;
  onClose(): void;
  /** More rows, before the others. */
  children?: React.ReactNode;
}) {
  return (
    <>
      <div className="px-3 py-2 text-sm wrap-anywhere">
        <p dir="auto" className="text-left font-medium">
          {shownName(email, name)}
        </p>
        <p className="text-muted">{email}</p>
      </div>
      {children}
      <Link href="/settings" className={ROW} onClick={onClose}>
        <Icon name="settings" className="size-4.5" />
        Settings
      </Link>
      <SignOutRow />
    </>
  );
}

function SignOutRow() {
  const { signOut, problem } = useSignOut();
  const [busy, start] = useTransition();
  return (
    <>
      <button type="button" className={ROW} disabled={busy} onClick={() => start(signOut)}>
        <Icon name="signOut" className="size-4.5" />
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {problem && (
        <p role="alert" className="px-3 py-2 text-sm font-semibold text-pretty">
          {problem}
        </p>
      )}
    </>
  );
}
