import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";

/** Runs a server function, and says in words what went wrong. */
export function useAction() {
  const [busy, start] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);

  const run = (work: () => Promise<object | void>) => {
    setProblem(null); // at once: in the transition, the old one would stay until the new try is over
    start(async () => {
      try {
        const answer = await work();
        if (answer && "error" in answer) setProblem(String(answer.error));
      } catch (error) {
        unstable_rethrow(error); // a redirect
        console.error(error);
        setProblem("That did not work. Check your connection and try again.");
      }
    });
  };

  return { busy, problem, run, clear: () => setProblem(null) };
}
