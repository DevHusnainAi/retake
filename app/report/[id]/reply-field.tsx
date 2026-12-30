"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { MAX_REPLY, type NewReply, type Pin } from "@/lib/reply-rules";
import { MAX_NAME } from "@/lib/report-rules";
import type { PlayerHandle } from "@/lib/use-player-handle";
import { keepReply, takeReply } from "./waiting-reply";

/** Follows the player without drawing the whole page again for every frame. */
function everyMoment(changed: () => void) {
  const timer = setInterval(changed, 100);
  return () => clearInterval(timer);
}

/** Writes a reply, to a moment when someone chose one in the player. Without an account, signing in comes first. */
export function ReplyField({
  player,
  retake,
  signedIn,
  name: known,
  canRename,
  onJump,
  onSend,
}: {
  player: React.RefObject<PlayerHandle | null>;
  /** The number of the retake that is open. */
  retake: number | null;
  /** With an email. */
  signedIn: boolean;
  /** Asked for when it is missing. */
  name?: string;
  /** A name in a workspace is not changed here. */
  canRename: boolean;
  /** Shows the moment of a reply that waited for signing in. */
  onJump(pin: Pin): void;
  /** Resolves to what went wrong, or null. */
  onSend(reply: NewReply): Promise<string | null>;
}) {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const clock = useSyncExternalStore(everyMoment, () => player.current?.clock() ?? "", () => "");
  const [typed, setTyped] = useState<string>();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  /** What is typed, with its moment, for when a new retake puts another field in this one's place. */
  const draft = useRef<Parameters<typeof keepReply>[0]>(null);
  useEffect(() => () => {
    if (draft.current?.text) keepReply(draft.current);
  }, []);
  /** The name field stays until a reply is sent with it. */
  const asks = signedIn && (known === undefined || typed !== undefined);
  const name = (typed ?? known ?? "").trim();

  const restore = useEffectEvent(() => {
    const waiting = takeReply();
    if (!waiting) return;
    setText(waiting.text);
    onJump(waiting);
    field.current?.focus();
  });
  useEffect(() => {
    // Later, because the player has to be there and may have to change to another retake.
    const timer = setTimeout(restore);
    return () => clearTimeout(timer);
  }, []);

  async function send(event: React.SubmitEvent) {
    event.preventDefault();
    if (!player.current) return;
    const moment = player.current.moment();
    draft.current = null;
    if (!signedIn) {
      keepReply({ text, retake, ...moment });
      return router.push(`/sign-in?next=${location.pathname}&new=1`);
    }
    setText("");
    setProblem(null);
    const failed = await onSend({ name, text: text.trim(), retake, ...moment });
    if (!failed) return setTyped(undefined); // it is in the account now
    setProblem(failed);
    setText((now) => now || text); // unless the next one is already being written
  }

  return (
    <form onSubmit={send} aria-label="Reply" className="mt-4 flex flex-wrap items-end gap-3">
      {asks && (
        <label className="flex w-full flex-col gap-1.5 text-sm text-muted">
          Your name
          <input
            className="field text-base text-ink"
            value={typed ?? known ?? ""}
            onChange={(event) => setTyped(event.target.value)}
            required
            pattern=".*\S.*"
            maxLength={MAX_NAME}
            autoComplete="name"
          />
        </label>
      )}
      <label className="flex min-w-0 flex-1 basis-52 flex-col gap-1.5 text-sm text-muted">
        <span>
          {clock ? (
            <>
              Reply at <span className="text-ink tabular-nums">{clock}</span>
            </>
          ) : (
            "Reply"
          )}
        </span>
        <input
          className="field w-full text-base text-ink"
          value={text}
          ref={field}
          onFocus={() => player.current?.pause()}
          onChange={(event) => {
            setText(event.target.value);
            if (player.current) draft.current = { text: event.target.value, retake, ...player.current.moment() };
          }}
          required={signedIn}
          pattern={signedIn ? ".*\\S.*" : undefined}
          maxLength={MAX_REPLY}
          autoComplete="off"
          enterKeyHint="send"
        />
      </label>
      <button type="submit" className="btn btn-secondary min-h-12">
        {signedIn ? "Send" : "Sign in to reply"}
      </button>
      {signedIn && canRename && !asks && (
        <p className="flex w-full items-center gap-2 text-sm text-muted">
          <span className="min-w-0 truncate">As {known}</span>
          <button type="button" className="link" onClick={() => setTyped(known)}>
            Change name
          </button>
        </p>
      )}
      {problem && (
        <p role="alert" className="w-full text-sm font-bold">
          Your reply was not sent. {problem}
        </p>
      )}
    </form>
  );
}
