"use client";

import { useOptimistic, useTransition } from "react";
import type { NewReply } from "@/lib/reply-rules";
import type { Reply } from "@/lib/story";

type Change = { add: Reply } | { remove: string };
type Server = {
  fromLink: boolean;
  send(reply: NewReply): Promise<{ saved: true } | { error: string }>;
  remove?(id: string): Promise<void>;
};

/** Replies show, and go away, before the server answers. If it fails, React goes back to `saved`. */
export function useReplies(saved: Reply[], server: Server) {
  const [, start] = useTransition();
  const [replies, change] = useOptimistic(saved, (now, step: Change) =>
    "add" in step ? [...now, step.add] : now.filter((reply) => reply.id !== step.remove),
  );

  /** Resolves to what went wrong, or null. */
  const run = (step: Change, work: () => Promise<string | null>) =>
    new Promise<string | null>((resolve) =>
      start(async () => {
        change(step);
        try {
          resolve(await work());
        } catch (error) {
          console.error(error);
          resolve("Check your connection and try again.");
        }
      }),
    );

  return {
    replies,
    send: (reply: NewReply) =>
      run({ add: { ...reply, fromLink: server.fromLink, createdAt: Date.now() } }, async () => {
        const answer = await server.send(reply);
        return "error" in answer ? answer.error : null;
      }),
    remove: (id: string) =>
      run({ remove: id }, async () => {
        await server.remove?.(id);
        return null;
      }),
  };
}
