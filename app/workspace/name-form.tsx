"use client";

import { useRouter } from "next/navigation";
import { createWorkspace, joinWorkspace } from "@/app/workspace-actions";
import { MAX_NAME } from "@/lib/report-rules";
import { useAction } from "./use-action";

const Name = ({ label, name, value, autoComplete }: { label: string; name: string; value?: string; autoComplete: string }) => (
  <label className="font-bold">
    {label}
    <input
      name={name}
      defaultValue={value}
      required
      pattern=".*\S.*"
      maxLength={MAX_NAME}
      autoComplete={autoComplete}
      className="field mt-1.5 block w-full"
    />
  </label>
);

/** Creates a workspace, or joins the one of an invite. Both need the name the others will see. */
export function NameForm({ yourName, invite }: { yourName?: string; invite?: { token: string; workspaceName: string } }) {
  const router = useRouter();
  const { busy, problem, run } = useAction();
  const label = invite ? `Join ${invite.workspaceName}` : "Create workspace";

  return (
    <form
      className="flex flex-col gap-4"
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
      {!invite && <Name label="Workspace name" name="workspace" autoComplete="organization" />}
      <Name label="Your name" name="you" value={yourName} autoComplete="name" />
      {problem && (
        <p role="alert" className="font-bold text-pretty">
          {problem}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-big" disabled={busy}>
        <span className="truncate">{busy ? "One moment…" : label}</span>
      </button>
    </form>
  );
}
