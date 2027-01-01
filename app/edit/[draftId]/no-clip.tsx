import Link from "next/link";
import { useRouter } from "next/navigation";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { deleteDraft } from "@/lib/local";
import type { Draft } from "@/lib/types";
import { Discard, studioOf } from "./discard";

export type Reason = "loading" | "missing" | "empty" | "failed";

/** The editor without a recording: not read yet, or why there is none and what to do. */
export function NoClip({ draft, reason }: { draft?: Draft; reason: Reason }) {
  const router = useRouter();
  return (
    <LightPage time="noon">
      <main className={light.message} role={reason === "loading" ? "status" : "alert"}>
        {reason === "loading" && <p>Opening your recording…</p>}
        {reason === "missing" && (
          <>
            <h1>Nothing to edit here</h1>
            <p>This recording was shared or deleted already, or it is in another browser.</p>
            <Link href="/record" className={light.solid}>
              Record a video
            </Link>
          </>
        )}
        {reason === "empty" && (
          <>
            <h1>Nothing was recorded</h1>
            <p>The recording stopped before its first second was over.</p>
            <button
              type="button"
              className={light.solid}
              onClick={async () => {
                await deleteDraft(draft!.id).catch(console.error);
                router.replace(studioOf(draft!));
              }}
            >
              Record again
            </button>
          </>
        )}
        {reason === "failed" && (
          <>
            <h1>This recording did not open</h1>
            <p>{draft ? "It is still in this browser. Close other tabs, then try again." : "This browser does not let Retake read what it stored. Leave private browsing, or allow this site to store data, then try again."}</p>
            <button type="button" className={light.solid} onClick={() => location.reload()}>
              Try again
            </button>
            {draft && <Discard draft={draft} />}
          </>
        )}
      </main>
    </LightPage>
  );
}
