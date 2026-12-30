"use client";

import { useState, useSyncExternalStore } from "react";
import { MAX_REPLY, type NewReply } from "@/lib/reply-rules";
import { MAX_NAME } from "@/lib/report-rules";
import type { PlayerHandle } from "@/lib/use-player-handle";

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

/** Writes a reply to the moment that the player shows. */
export function ReplyField({
  player,
  retake,
  memberName,
  onSend,
}: {
  player: React.RefObject<PlayerHandle | null>;
  /** The number of the retake that is open. */
  retake: number | null;
  /** Set when there is no need to ask for a name. */
  memberName?: string;
  /** Resolves to what went wrong, or null. */
  onSend(reply: NewReply): Promise<string | null>;
}) {
  const clock = useSyncExternalStore(everyMoment, () => player.current?.clock() ?? "0:00.0", () => "0:00.0");
  const known = useSyncExternalStore(() => () => {}, savedName, () => "");
  const [typed, setTyped] = useState<string>();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  /** The name field stays until a reply is sent with it. */
  const asks = memberName === undefined && (known === "" || typed !== undefined);
  const name = memberName ?? typed ?? known;

  async function send(event: React.SubmitEvent) {
    event.preventDefault();
    if (!player.current) return;
    const moment = player.current.moment();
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
    <form onSubmit={send} aria-label="Reply" className="mt-4 flex flex-wrap items-end gap-3">
      {asks && (
        <label className="flex w-full flex-col gap-1 text-sm text-muted sm:w-44">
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
      <label className="flex min-w-0 flex-1 basis-52 flex-col gap-1 text-sm text-muted">
        <span>
          Reply at <span className="text-ink tabular-nums">{clock}</span>
        </span>
        <input
          className="field w-full text-base text-ink"
          value={text}
          onFocus={() => player.current?.pause()}
          onChange={(event) => setText(event.target.value)}
          required
          pattern=".*\S.*"
          maxLength={MAX_REPLY}
          autoComplete="off"
          enterKeyHint="send"
        />
      </label>
      <button type="submit" className="btn btn-secondary min-h-12">
        Send
      </button>
      {memberName === undefined && !asks && (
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
