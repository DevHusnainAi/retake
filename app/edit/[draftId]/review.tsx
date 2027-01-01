"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LightPage, Face } from "@/app/light/frame";
import { Player } from "@/app/r/[token]/player";
import css from "@/app/record/record.module.css";
import { deleteDraft } from "@/lib/local";
import { useMyName } from "@/lib/my-name";
import { LEFT_WORKSPACE, MAX_NAME, MAX_TEXT } from "@/lib/report-rules";
import { smallPhoto } from "@/lib/small-photo";
import { pairSteps } from "@/lib/sync";
import type { Draft, Sender } from "@/lib/types";
import type { Clip } from "./clip";
import { ENDED } from "./ended";
import { LinkCard } from "./link-card";
import { useShare } from "./use-share";

/** What was just recorded: watch it, name it, and get the link. */
export function Review({
  draft,
  clip,
  sender,
  ended,
}: {
  draft: Draft;
  clip: Clip;
  /** Who the videos of this account are from. Null for someone new. */
  sender: Sender | null;
  ended?: string;
}) {
  const router = useRouter();
  const { busy, problem, share } = useShare(draft, clip);
  const [kept, keep] = useMyName();
  const [name, setName] = useState<string>();
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [photoProblem, setPhotoProblem] = useState(false);
  const [asks, setAsks] = useState(false);
  const [title, setTitle] = useState(draft.title);
  const take = { steps: draft.steps.flatMap((s) => (s.t === null ? [] : [{ ...s, t: s.t }])), duration: clip.duration };
  const usual = `Video from ${new Date(draft.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`;
  const mine = name ?? sender?.name ?? kept;
  // Only when they ask for it: the video was meant for everyone in the workspace.
  const left = problem === LEFT_WORKSPACE;

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  return (
    <LightPage time="noon" locked={busy !== null}>
      <main className={css.main} data-phase="review">
        <div className={css.title}>
          <h1>Ready to share</h1>
        </div>
        <Player video={{ ...take, video: clip.screen }} segments={pairSteps(take, take)} cam={clip.cam} />
        <form
          className={css.panel}
          aria-label="Share it"
          onSubmit={(event) => {
            event.preventDefault();
            keep(mine.trim());
            void share({
              title: title.trim() || usual,
              name: mine.trim(),
              photo: photo?.file,
              workspaceId: left ? undefined : draft.workspaceId,
            });
          }}
        >
          <h2>Details</h2>
          <label className={css.field}>
            Title
            <textarea
              rows={1}
              placeholder={usual}
              value={title}
              maxLength={MAX_TEXT}
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }}
            />
          </label>
          <div className={css.from}>
            <label className={css.photo} title="Choose a photo">
              <Face name={mine} photo={photo?.url ?? sender?.photo} />
              <input
                type="file"
                accept="image/*"
                aria-label="Your photo"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  try {
                    const small = await smallPhoto(file);
                    setPhoto({ file: small, url: URL.createObjectURL(small) });
                    setPhotoProblem(false);
                  } catch {
                    setPhotoProblem(true);
                  }
                }}
              />
              <span aria-hidden="true">+</span>
            </label>
            <label className={css.field}>
              From
              <input
                value={mine}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                required
                pattern=".*\S.*"
                maxLength={MAX_NAME}
                autoComplete="name"
              />
            </label>
          </div>
          <LinkCard clip={clip} steps={take.steps} title={title.trim() || usual} name={mine.trim()} />
          <div className={css.go}>
            {ended && ENDED[ended] && <p role="status">{ENDED[ended]}</p>}
            {(problem || photoProblem) && <p role="alert">{problem ?? "This photo did not open. Try another one."}</p>}
            <button type="submit" className={css.record} disabled={busy !== null}>
              {busy && <span className={css.fill} style={{ transform: `scaleX(${busy.share})` }} />}
              <b aria-live="polite">{busy ? busy.doing : left ? "Save in Mine" : "Get the link"}</b>
            </button>
            {asks ? (
              <button
                type="button"
                className={css.discard}
                disabled={busy !== null}
                onBlur={() => setAsks(false)}
                onClick={async () => {
                  await deleteDraft(draft.id);
                  router.replace("/record");
                }}
              >
                Press again to delete it
              </button>
            ) : (
              <button type="button" className={css.discard} disabled={busy !== null} onClick={() => setAsks(true)}>
                Delete and record again
              </button>
            )}
          </div>
        </form>
      </main>
    </LightPage>
  );
}
