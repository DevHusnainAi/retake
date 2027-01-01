"use client";

import { useEffect, useRef, useState } from "react";
import { Portrait } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { AiName } from "@/app/report/[id]/ai-name";
import { useMyName } from "@/lib/my-name";
import { MAX_REPLY } from "@/lib/reply-rules";
import { MAX_NAME } from "@/lib/report-rules";
import { formatTime } from "@/lib/steps";
import { colored, REACTIONS } from "./people";
import type { PlayerRef } from "./player";
import type { Placed } from "./watch";
import css from "./watch.module.css";

/** How long a comment stays lit after the video passes it. */
const LIT = 4;

export function Comments({
  comments,
  reactions,
  now,
  known,
  player,
  onPost,
}: {
  comments: Placed[];
  reactions: Placed[];
  now: number;
  known?: string;
  player: React.RefObject<PlayerRef | null>;
  /** Resolves to what went wrong, or null. Without it there is nothing to write with. */
  onPost?(text: string, name: string, time: number): Promise<string | null>;
}) {
  const [kept, keepName] = useMyName();
  const [typed, setTyped] = useState<string>();
  const [text, setText] = useState("");
  const [writing, setWriting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const name = (typed ?? (known || kept)).trim();
  const lit = comments.findLast(({ time }) => time !== null && time <= now + 0.25 && now - time < LIT);

  const list = useRef<HTMLOListElement>(null);
  const litAt = lit ? comments.indexOf(lit) : -1;
  // The list follows the video, but never moves the page. Not while someone writes or reads in it.
  useEffect(() => {
    const row = list.current?.children[litAt] as HTMLElement | undefined;
    if (!row || list.current!.matches(":hover")) return;
    list.current!.scrollTo({ top: row.offsetTop - 40, behavior: "smooth" });
  }, [litAt, comments.length]);

  async function post(words: string, by: string) {
    setProblem(null);
    const failed = await onPost!(words, by, player.current?.time() ?? 0);
    setProblem(failed);
    return !failed;
  }

  async function submit(event: React.SubmitEvent) {
    event.preventDefault();
    const words = text.trim();
    if (!words) return field.current?.focus();
    keepName(name);
    setText("");
    if (!(await post(words, name))) setText((now) => now || words); // unless the next one is already being written
  }

  return (
    <section aria-label="Comments" className={css.panel}>
      <h2>
        Comments {comments.length > 0 && <span>{comments.length}</span>}
        {onPost && !known && <small>No account needed</small>}
      </h2>
      {comments.length === 0 ? (
        <p className={css.empty}>
          <b>No comments yet</b>
          {onPost && "Pause anywhere and write what you think. It stays on that moment."}
        </p>
      ) : (
        <ol ref={list} className={css.list}>
          {comments.map((comment, i) => (
            <li
              key={comment.id ?? `${comment.createdAt}-${i}`}
              style={colored(comment.hue)}
              data-lit={comment === lit || undefined}
            >
              <span className={css.face} aria-hidden="true">
                <Portrait {...comment} />
              </span>
              <div>
                <p className={css.by}>
                  {comment.agent ? <AiName name={comment.agent} /> : <b>{comment.name}</b>}
                  {comment.time !== null && (
                    <button
                      type="button"
                      aria-label={`Go to ${formatTime(comment.time)}`}
                      onClick={() => player.current?.seek(comment.time!)}
                    >
                      {formatTime(comment.time)}
                    </button>
                  )}
                </p>
                <p className={css.words}>{comment.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {onPost && (
        <div className={css.write}>
          <div className={css.reactions} role="group" aria-label="React to this moment">
            {REACTIONS.map((emoji) => {
              const count = reactions.filter((reaction) => reaction.text === emoji).length;
              return (
                <button key={emoji} type="button" aria-label={`React ${emoji}, ${count} so far`} onClick={() => post(emoji, name || "Guest")}>
                  <span>{emoji}</span>
                  {count > 0 && <small>{count}</small>}
                </button>
              );
            })}
          </div>
          <form onSubmit={submit} aria-label="Write a comment" data-open={writing || text !== "" || undefined}>
            <textarea
              ref={field}
              rows={1}
              aria-label={`Comment at ${formatTime(now)}`}
              placeholder={`Comment at ${formatTime(now)}`}
              value={text}
              maxLength={MAX_REPLY}
              onFocus={() => {
                player.current?.pause();
                setWriting(true);
              }}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                // On a phone the key makes a line. So does the one that ends a word in Japanese.
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                if (matchMedia("(pointer: coarse)").matches) return;
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }}
            />
            <div className={css.send}>
              {(writing || text) && !known ? (
                <input
                  aria-label="Your name"
                  placeholder="Your name"
                  value={typed ?? kept}
                  onChange={(event) => setTyped(event.target.value)}
                  required
                  pattern=".*\S.*"
                  maxLength={MAX_NAME}
                  autoComplete="name"
                />
              ) : (
                <span>{known && `As ${known}`}</span>
              )}
              <button type="submit" className={light.solid} data-ready={text.trim() !== "" || undefined}>
                Comment
              </button>
            </div>
          </form>
          {problem && (
            <p role="alert" className={css.problem}>
              That was not sent. {problem}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
