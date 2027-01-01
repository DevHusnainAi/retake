"use client";

import { useRouter } from "next/navigation";
import { deleteWorkspace, leaveWorkspace } from "@/app/workspace-actions";
import { Ask } from "./ask";
import styles from "./workspace.module.css";

/** The quiet end of the page: out of the workspace, or for its owner the end of it. */
export function Leave({ name, isOwner, videos }: { name: string; isOwner: boolean; videos: number }) {
  const router = useRouter();
  if (isOwner && videos > 0) {
    return <p className={styles.leave}>You can delete this workspace when there are no videos in it.</p>;
  }
  return (
    <div className={styles.leave}>
      {isOwner ? (
        <Ask
          label="Delete this workspace"
          title={`Delete ${name}?`}
          text="Everyone in it loses it, and the invite link stops working. There are no videos in it."
          yes="Delete workspace"
          busyText="Deleting…"
          onYes={async () => {
            const answer = await deleteWorkspace();
            if (!answer) router.replace("/");
            return answer;
          }}
        />
      ) : (
        <Ask
          label="Leave this workspace"
          title={`Leave ${name}?`}
          text="You can no longer open its videos, also not the ones you made here. They stay for the others. To come back you need an invite link."
          yes="Leave"
          busyText="Leaving…"
          icon="signOut"
          onYes={async () => {
            await leaveWorkspace();
            router.replace("/");
          }}
        />
      )}
    </div>
  );
}
