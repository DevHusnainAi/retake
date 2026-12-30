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
export function ReplyBox({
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
  const field = useRef<HTMLTextAreaElement>(null);
  const clock = useSyncExternalStore(everyMoment, () => player.current?.clock() ?? "", () => "");
  const [typed, setTyped] = useState<string>();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  /** What is typed, with its moment, for when a new retake puts another field in this one's place. */
  const draft = useRef<Parameters<typeof keepReply>[0]>(null);
  useEffect(() => () => {
    if (draft.current?.text) keepReply(draft.current);
  }, []);
  /** Asked only of someone who writes. Then it stays until a reply is sent with it. */
  const asks = signedIn && (typed !== undefined || (known === undefined && text !== ""));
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
    if (signedIn && !text.trim()) return field.current?.focus();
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
    <form onSubmit={send} aria-label="Reply" className="reply">
      <label className="sr-only" htmlFor="reply">
        {clock ? `Reply at ${clock}` : "Reply"}
      </label>
      <textarea
        id="reply"
        ref={field}
        rows={1}
        placeholder="Write a reply"
        value={text}
        onFocus={() => player.current?.pause()}
        onChange={(event) => {
          setText(event.target.value);
          if (player.current) draft.current = { text: event.target.value, retake, ...player.current.moment() };
        }}
        onKeyDown={(event) => {
          // On a phone the key makes a line, as everywhere else there. So does the one that ends a word in Japanese.
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          if (matchMedia("(pointer: coarse)").matches) return;
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }}
        maxLength={MAX_REPLY}
        autoComplete="off"
      />
      {asks && (
        <label className="flex items-center gap-3 border-t border-line text-sm text-muted">
          Your name
          <input
            className="h-11 min-w-0 flex-1 text-base text-ink"
            value={typed ?? known ?? ""}
            onChange={(event) => setTyped(event.target.value)}
            autoFocus={known !== undefined}
            required
            pattern=".*\S.*"
            maxLength={MAX_NAME}
            autoComplete="name"
          />
        </label>
      )}
      <div className="flex min-h-tap items-center gap-2">
        {clock && (
          <span aria-hidden="true" className="chip">
            {clock}
          </span>
        )}
        {signedIn && known !== undefined && !asks && (
          canRename ? (
            <button
              type="button"
              aria-label={`as ${known}, change name`}
              className="tap -mx-1 min-h-tap min-w-0 truncate rounded-xl px-1 text-sm text-muted"
              onClick={() => setTyped(known)}
            >
              as {known}
            </button>
          ) : (
            <span className="min-w-0 truncate text-sm text-muted">as {known}</span>
          )
        )}
        <button type="submit" className="btn btn-secondary ml-auto shrink-0">
          {signedIn ? "Send" : "Sign in to reply"}
        </button>
      </div>
      {problem && (
        <p role="alert" className="text-sm font-semibold">
          Your reply was not sent. {problem}
        </p>
      )}
    </form>
  );
}
