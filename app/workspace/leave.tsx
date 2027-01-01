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
          question={`Delete ${name}?`}
          text="Everyone in it loses it, and the invite link stops working. There are no videos in it."
          yes="Yes, delete it"
          action={async () => {
            const answer = await deleteWorkspace();
            if (!answer) router.replace("/");
            return answer;
          }}
        />
      ) : (
        <Ask
          label="Leave this workspace"
          question={`Leave ${name}?`}
          text="You can no longer open its videos, also not the ones you made here. They stay for the others. To come back you need an invite link."
          yes="Yes, leave"
          action={async () => {
            await leaveWorkspace();
            router.replace("/");
          }}
        />
      )}
    </div>
  );
}
