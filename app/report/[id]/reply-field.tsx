"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { MAX_REPLY, type NewReply, type Pin } from "@/lib/reply-rules";
import { MAX_NAME } from "@/lib/report-rules";
import type { PlayerHandle } from "@/lib/use-player-handle";
import { keepReply, takeReply } from "./waiting-reply";

const NAME = "retake-name";

/** The name typed last time. A browser can refuse to remember it. */
function savedName() {
  try {
    return localStorage.getItem(NAME) ?? "";
  } catch {
    return "";
  }
}

function saveName(name: string) {
  try {
    localStorage.setItem(NAME, name);
  } catch {
    // Then it is asked again next time.
  }
}

/** Follows the player without drawing the whole page again for every frame. */
function everyMoment(changed: () => void) {
  const timer = setInterval(changed, 100);
  return () => clearInterval(timer);
}

/** Writes a reply to the moment that the player shows. Without an account, signing in comes first. */
export function ReplyField({
  player,
  retake,
  signedIn,
  memberName,
  onJump,
  onSend,
}: {
  player: React.RefObject<PlayerHandle | null>;
  /** The number of the retake that is open. */
  retake: number | null;
  /** With an email. */
  signedIn: boolean;
  /** Set when there is no need to ask for a name. */
  memberName?: string;
  /** Shows the moment of a reply that waited for signing in. */
  onJump(pin: Pin): void;
  /** Resolves to what went wrong, or null. */
  onSend(reply: NewReply): Promise<string | null>;
}) {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const clock = useSyncExternalStore(everyMoment, () => player.current?.clock() ?? "0:00.0", () => "0:00.0");
  const known = useSyncExternalStore(() => () => {}, savedName, () => "");
  const [typed, setTyped] = useState<string>();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  /** The name field stays until a reply is sent with it. */
  const asks = signedIn && memberName === undefined && (known === "" || typed !== undefined);
  const name = memberName ?? typed ?? known;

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
    if (!signedIn) {
      keepReply({ text, retake, ...moment });
      return router.push(`/sign-in?next=${location.pathname}`);
    }
    setText("");
    setProblem(null);
    if (asks) {
      saveName(name.trim());
      setTyped(undefined);
    }
    const failed = await onSend({ name: name.trim(), text: text.trim(), retake, ...moment });
    if (!failed) return;
    setProblem(failed);
    setText((now) => now || text); // unless the next one is already being written
  }

  return (
    <form onSubmit={send} aria-label="Reply" className="flex flex-wrap items-end gap-3">
      {asks && (
        <label className="flex w-full flex-col gap-1.5 text-sm text-muted">
          Your name
          <input
            className="field text-base text-ink"
            value={name}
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
          Reply at <span className="text-ink tabular-nums">{clock}</span>
        </span>
        <input
          className="field w-full text-base text-ink"
          value={text}
          ref={field}
          onFocus={() => player.current?.pause()}
          onChange={(event) => setText(event.target.value)}
          required={signedIn}
          pattern={signedIn ? ".*\\S.*" : undefined}
          maxLength={MAX_REPLY}
          autoComplete="off"
          enterKeyHint="send"
        />
      </label>
      <button type="submit" className={`btn btn-secondary min-h-12 ${signedIn ? "" : "w-full"}`}>
        {signedIn ? "Send" : "Sign in to reply"}
      </button>
      {signedIn && memberName === undefined && !asks && (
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
