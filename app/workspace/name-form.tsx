"use client";

import { useRouter } from "next/navigation";
import styles from "@/app/account-pages/account-pages.module.css";
import { TextField } from "@/app/account-pages/fields";
import { createWorkspace, joinWorkspace } from "@/app/workspace-actions";
import { MAX_NAME } from "@/lib/report-rules";
import { useAction } from "./use-action";

const RULES = { pattern: ".*\\S.*", maxLength: MAX_NAME };

/** Creates a workspace, or joins the one of an invite. Both need the name the others will see. */
export function NameForm({ yourName, invite }: { yourName?: string; invite?: { token: string; workspaceName: string } }) {
  const router = useRouter();
  const { busy, problem, run } = useAction();

  return (
    <form
      // Pressed before React is there, the browser sends the form itself. Never in the address.
      method="post"
      noValidate // the server says what is missing, under the fields
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        if (busy) return;
        const form = new FormData(event.currentTarget);
        const [workspace, you] = [String(form.get("workspace")), String(form.get("you"))];
        run(async () => {
          // After creating one this same page shows it, with the invite link.
          if (!invite) return createWorkspace(workspace, you);
          const joined = await joinWorkspace(invite.token, you);
          if ("error" in joined) return joined;
          router.replace(`/?in=${joined.workspaceId}`);
        });
      }}
    >
      {!invite && <TextField label="Workspace name" name="workspace" autoComplete="organization" {...RULES} />}
      <TextField label="Your name" name="you" defaultValue={yourName} autoComplete="name" {...RULES} />
      {problem && (
        <p role="alert" className={styles.bad}>
          {problem}
        </p>
      )}
      <button type="submit" className={`${styles.go} truncate px-5`} disabled={busy}>
        {busy ? "One moment…" : invite ? `Join ${invite.workspaceName}` : "Create workspace"}
      </button>
    </form>
  );
}
