"use client";

import { useRouter } from "next/navigation";
import { Component, useEffect, useEffectEvent, useState } from "react";
import type { Version } from "@/lib/story";

const EVERY = 10_000;

type Held = { element: Element; top: number } | null;

/** When something new comes in, the field someone types in stays where it is in the window, or else what
 * they read. A class, because only this sees the page right before a change. */
class HoldStill extends Component<Version> {
  getSnapshotBeforeUpdate(): Held {
    const active = document.activeElement;
    const middle = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    // A list that scrolls by itself shows its newest row by itself, and the page stays.
    const element = active?.matches("input, textarea") ? active : (middle?.closest(".newest") ?? middle);
    return element && { element, top: element.getBoundingClientRect().top };
  }
  componentDidUpdate(before: Version, _: unknown, held: Held) {
    // Another retake is another player, and that was asked for.
    if (!held?.element.isConnected || before.retakes !== this.props.retakes) return;
    scrollBy({ top: held.element.getBoundingClientRect().top - held.top, behavior: "instant" });
  }
  render() {
    return null;
  }
}

/** Keeps an open bug up to date. Replies, "I fixed it" and results come by themselves. A new retake
 * changes the player, so it waits for a press, and everything after it waits too. */
export function LiveUpdates({ path, gone, version, retakes }: Version & {
  /** Of the page. */
  path: string;
  /** Said when the bug cannot be opened any more. */
  gone: string;
}) {
  const router = useRouter();
  /** The last answer, or null when there is nothing to see any more. */
  const [latest, setLatest] = useState<Version | null>({ version, retakes });

  const ask = useEffectEvent(async (signal: AbortSignal) => {
    const answer = await fetch(`${path}/version`, { cache: "no-store", signal });
    if (answer.status === 404) return setLatest(null);
    if (!answer.ok) return;
    const now: Version = await answer.json();
    if (signal.aborted) return;
    setLatest(now);
    if (now.version !== version && now.retakes === retakes) router.refresh();
  });

  useEffect(() => {
    const stop = new AbortController();
    let busy = false;
    const look = async () => {
      if (document.hidden || busy) return;
      busy = true;
      // Without a connection it is simply asked again.
      await ask(AbortSignal.any([stop.signal, AbortSignal.timeout(EVERY)])).catch(() => {});
      busy = false;
    };
    const timer = setInterval(look, EVERY);
    document.addEventListener("visibilitychange", look);
    return () => {
      stop.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);

  const isNew = latest !== null && latest.retakes > retakes;
  return (
    // At the top: at the bottom it would cover the field of someone who types.
    <div role="status" className="pointer-events-none fixed inset-x-4 top-2 z-10 flex justify-center">
      <HoldStill version={version} retakes={retakes} />
      {(isNew || !latest) && (
        <div className="pointer-events-auto flex items-center gap-4 rounded-xl border border-line bg-raised py-2 pr-2 pl-4">
          <p className="py-2">{latest ? "There is a new retake." : gone}</p>
          {latest && (
            <button type="button" className="btn btn-primary" onClick={() => router.refresh()}>
              Show it
            </button>
          )}
        </div>
      )}
    </div>
  );
}
