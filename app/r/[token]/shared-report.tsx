"use client";

import { startTransition, useOptimistic, useState } from "react";
import { claimFix } from "@/app/actions";
import { EXAMPLE } from "@/lib/example";
import type { SharedReport } from "@/lib/reports";
import type { Story } from "@/lib/story";
import { DevNext } from "./dev-next";
import { Watch } from "./watch";

/** What someone with the link sees: the video, and next to its retake as soon as there is one. It is one
 * page for both, so what someone is typing stays when a retake comes in. */
export function SharedReportView({
  token,
  title,
  sender,
  bug,
  retake,
  status: savedStatus,
  story,
  name,
  children,
}: SharedReport & {
  token: string;
  story: Story;
  /** Of someone who is signed in. */
  name?: string;
  /** Above the page. */
  children?: React.ReactNode;
}) {
  // "I fixed it" shows at once and is sent behind that. If sending fails, React goes back to what is saved.
  const [status, showStatus] = useOptimistic(savedStatus);
  const [failed, setFailed] = useState(false);
  const isExample = token === EXAMPLE;
  /** A plain video without steps is only to watch and comment on. */
  const isBug = retake !== undefined || bug.steps.length > 0 || status !== "open";

  function fix() {
    setFailed(false);
    startTransition(async () => {
      showStatus("fix_in");
      try {
        await claimFix(token);
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    });
  }

  return (
    <Watch
      token={token}
      title={title}
      sender={sender}
      video={bug}
      retake={retake && { video: retake, number: story.retakes.length }}
      status={isBug ? status : undefined}
      createdAt={story.createdAt}
      saved={story.replies}
      name={name}
      isClosed={isExample}
      above={children}
    >
      {isBug && (
        <DevNext
          token={token}
          bug={{ title, status, steps: bug.steps, retakes: story.retakes, replies: story.replies }}
          newest={story.retakes.at(-1)}
          isExample={isExample}
          failed={failed}
          onFix={fix}
        />
      )}
    </Watch>
  );
}
