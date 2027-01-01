"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/app/icons";
import { Face } from "@/app/light/frame";
import css from "@/app/record/record.module.css";
import { saveDraft } from "@/lib/local";
import { useMyName } from "@/lib/my-name";
import { LEFT_WORKSPACE, MAX_NAME, MAX_TEXT } from "@/lib/report-rules";
import { smallPhoto } from "@/lib/small-photo";
import type { Draft, Sender } from "@/lib/types";
import type { Clip } from "./clip";
import { Finish } from "./finish";
import { useShare } from "./use-share";

/** A first video: name it, and get the link. */
export function Review({
  draft: saved,
  clip,
  sender,
  videos,
  ended,
}: {
  draft: Draft;
  clip: Clip;
  /** Who the videos of this account are from. Null for someone new. */
  sender: Sender | null;
  videos: boolean;
  ended?: string;
}) {
  const [cut, setCut] = useState(saved.cut);
  const draft = { ...saved, cut };
  const { busy, problem, cutFailed, share } = useShare(draft, clip);
  const [kept, keep] = useMyName();
  const [name, setName] = useState<string>();
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [photoProblem, setPhotoProblem] = useState(false);
  const [title, setTitle] = useState(saved.title);
  const usual = `Video from ${new Date(draft.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`;
  const mine = name ?? sender?.name ?? kept;
  // Only when they press again: the video was meant for everyone in the workspace.
  const left = problem === LEFT_WORKSPACE;

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  // So that the title and the cut are still there when the tab is closed.
  useEffect(() => {
    saveDraft({ ...saved, title, cut }).catch(console.error);
  }, [saved, title, cut]);

  function save(full = false) {
    keep(mine.trim());
    void share({
      title: title.trim() || usual,
      sender: { name: mine.trim(), photo: photo?.file, workspaceId: left ? undefined : draft.workspaceId },
      full,
    });
  }

  return (
    <Finish
      draft={draft}
      clip={clip}
      name="Share it"
      videos={videos}
      ended={ended}
      busy={busy}
      problem={problem ?? (photoProblem ? "This photo did not open. Try another one." : null)}
      onCut={setCut}
      onSave={() => save()}
      onSaveFull={cutFailed ? () => save(true) : undefined}
    >
      <div className={css.field}>
        {/* For the eye. A screen reader has the name of the field itself. */}
        <span aria-hidden="true" className={css.label}>
          Title
        </span>
        <textarea
          rows={2}
          aria-label="Title"
          placeholder={usual}
          value={title}
          maxLength={MAX_TEXT}
          onChange={(event) => setTitle(event.target.value.replace(/[\r\n]+/g, " "))}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }}
        />
      </div>
      <span aria-hidden="true" className={css.label}>
        From
      </span>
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
        <div className={css.field}>
          <input
            aria-label="From"
            value={mine}
            onChange={(event) => setName(event.target.value)}
            // Left empty, a video is from nobody, or from the name the account already has.
            placeholder={sender?.name ?? "Your name (optional)"}
            maxLength={MAX_NAME}
            autoComplete="name"
          />
        </div>
      </div>
      <div className={css.with}>
        <p className={css.label}>With one link</p>
        <ul>
          <li>
            <span>
              <Icon name="comment" className="size-[18px]" />
            </span>
            <p>
              <b>Watch and comment</b>No account needed
            </p>
          </li>
          <li>
            <span>
              <Icon name="again" className="size-[18px]" />
            </span>
            <p>
              <b>Record it again later</b>The same link shows before and after
            </p>
          </li>
        </ul>
      </div>
    </Finish>
  );
}
