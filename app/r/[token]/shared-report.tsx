"use client";

import Link from "next/link";
import { startTransition, useEffect, useOptimistic, useState } from "react";
import { claimFix } from "@/app/actions";
import light from "@/app/light/light.module.css";
import { commentOnLink } from "@/app/reply-actions";
import { EXAMPLE } from "@/lib/example";
import { showsStatus } from "@/lib/report-rules";
import type { SharedReport } from "@/lib/reports";
import type { Story } from "@/lib/story";
import { CopyLink } from "./copy-link";
import { DevNext } from "./dev-next";
import { Room, Watch } from "./watch";

/** Straight from the recorder, which copied the link already. */
function useFresh() {
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("copied")) return;
    const show = setTimeout(() => {
      history.replaceState(null, "", location.pathname);
      setFresh(true);
    });
    const hide = setTimeout(() => setFresh(false), 6000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);
  return fresh;
}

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
  // "I changed it" shows at once and is sent behind that. If sending fails, React goes back to what is saved.
  const [status, showStatus] = useOptimistic(savedStatus);
  const [failed, setFailed] = useState(false);
  const isExample = token === EXAMPLE;
  const fresh = useFresh();
  const hasStatus = showsStatus(status, bug.steps.length, retake !== undefined);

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
      title={title}
      status={hasStatus ? status : undefined}
      createdAt={story.createdAt}
      sender={sender}
      above={children}
      actions={
        <>
          <CopyLink token={token} look="quiet" copied={fresh} />
          <Link href="/record" className={light.solid}>
            <span>
              Record<span className={light.wideOnly}> a video</span>
            </span>
          </Link>
        </>
      }
    >
      <Room
        video={bug}
        retake={retake && { video: retake, number: story.retakes.length }}
        saved={story.replies}
        name={name}
        send={(comment) => commentOnLink(token, comment)}
        isClosed={isExample}
      />
      {hasStatus && (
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
