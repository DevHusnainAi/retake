"use client";

import { useRouter } from "next/navigation";
import { Component, useEffect, useEffectEvent, useState } from "react";
import type { Version } from "@/lib/story";
import light from "./light/light.module.css";
import { Message } from "./message";

const EVERY = 10_000;

type Held = { element: Element; top: number; room: number } | null;

/** Someone writes a reply or a comment, or is about to send it. */
const isTyping = () => Boolean(document.activeElement?.closest("form"));
/** How much of the top of the window the message has for itself. */
const roomForMessage = () => document.querySelector<HTMLElement>("[data-room]")?.offsetHeight ?? 0;

/** When something new comes in, the field someone types in stays where it is in the window, or else what
 * they read. A message at the top moves it down by its own height, so that it covers nothing.
 * A class, because only this sees the page right before a change. */
class HoldStill extends Component<Version> {
  getSnapshotBeforeUpdate(): Held {
    const active = document.activeElement;
    const middle = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    const element = active?.matches("input, textarea") ? active : middle;
    return element && { element, top: element.getBoundingClientRect().top, room: roomForMessage() };
  }
  componentDidUpdate(before: Version, _: unknown, held: Held) {
    // Another retake is another player, and that was asked for.
    if (!held?.element.isConnected || before.retakes !== this.props.retakes) return;
    const top = held.top + roomForMessage() - held.room;
    scrollBy({ top: held.element.getBoundingClientRect().top - top, behavior: "instant" });
  }
  render() {
    return null;
  }
}

/** Keeps an open bug up to date. Replies, "I changed it" and results come by themselves. A new retake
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
  /** The message came while someone was typing: it waits above the page until they are done. */
  const [waits, setWaits] = useState(false);

  const hasMessage = latest === null || latest.retakes > retakes;

  const ask = useEffectEvent(async (signal: AbortSignal) => {
    const answer = await fetch(`${path}/version`, { cache: "no-store", signal });
    if (answer.status === 404) {
      if (!hasMessage) setWaits(isTyping());
      return setLatest(null);
    }
    if (!answer.ok) return;
    const now: Version = await answer.json();
    if (signal.aborted) return;
    if (now.retakes > retakes && !hasMessage) setWaits(isTyping());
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

  useEffect(() => {
    if (!hasMessage || !waits) return;
    // Not when the focus leaves: the page would move away under the press that took it.
    const look = () => setWaits(isTyping());
    document.addEventListener("click", look);
    document.addEventListener("keyup", look);
    return () => {
      document.removeEventListener("click", look);
      document.removeEventListener("keyup", look);
    };
  }, [hasMessage, waits]);

  return (
    // A row of its own above the page. It stays in the window when the page scrolls.
    <div role="status" data-room={(hasMessage && !waits) || undefined} className="top-0 z-10 data-room:sticky">
      <HoldStill version={version} retakes={retakes} />
      {hasMessage && (
        <div className="flex h-(--room) items-center justify-center">
          <Message icon={latest ? "recorded" : "linkOff"}>
            <p>{latest ? "It was recorded again." : gone}</p>
            {latest && (
              <button type="button" className={light.solid} onClick={() => router.refresh()}>
                Show it
              </button>
            )}
          </Message>
        </div>
      )}
    </div>
  );
}
