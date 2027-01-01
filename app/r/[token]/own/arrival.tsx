"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import css from "@/app/r/[token]/watch.module.css";

/** Right after "Get the link": whether it is on the clipboard. Null on every later visit. */
export type Arrival = "copied" | "failed" | null;

/** The recorder says in the address how the copying went. */
export function useArrival(path: string) {
  const [arrival, setArrival] = useState<Arrival>(null);

  useEffect(() => {
    const how = new URLSearchParams(location.search);
    if (!how.has("copied") && !how.has("copy")) return;
    const timer = setTimeout(() => {
      history.replaceState(null, "", location.pathname);
      setArrival(how.has("copied") ? "copied" : "failed");
    });
    return () => clearTimeout(timer);
  }, []);

  // A browser only copies for a page that someone is looking at. Who went to another tab during the upload
  // gets the link when they come back, if the browser allows that without a press.
  useEffect(() => {
    if (arrival !== "failed") return;
    const again = () =>
      navigator.clipboard?.writeText(location.origin + path).then(
        () => setArrival("copied"),
        () => {}, // the button is there
      );
    if (document.hasFocus()) void again();
    addEventListener("focus", again, { once: true });
    return () => removeEventListener("focus", again);
  }, [arrival, path]);

  return [arrival, setArrival] as const;
}

/** Near the title: paste it, or copy it by hand. */
export function ArrivalNote({ arrival, path, onCopied }: { arrival: Arrival; path: string; onCopied(): void }) {
  const field = useRef<HTMLInputElement>(null);
  const failed = arrival === "failed";
  useEffect(() => {
    if (failed) field.current?.select();
  }, [failed]);

  async function copy() {
    field.current?.select();
    try {
      await navigator.clipboard.writeText(location.origin + path);
      onCopied();
    } catch {
      // It stays selected, for Ctrl+C or a long press.
    }
  }

  if (!arrival) return null;
  return (
    <div className={css.arrival} data-note role="status">
      {failed ? (
        <>
          <input ref={field} readOnly aria-label="Link to share" value={location.origin + path} onFocus={(event) => event.target.select()} />
          <button type="button" className={light.solid} onClick={copy}>
            Copy link
          </button>
        </>
      ) : (
        <p>
          <Icon name="check" className="size-4" />
          Link copied. Paste it anywhere.
        </p>
      )}
    </div>
  );
}
