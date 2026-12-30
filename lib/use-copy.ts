import { useEffect, useState } from "react";

/** Copies text. `state` is "copied" for a moment, or "failed" when the browser refused. */
export function useCopy() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  /** Resolves to whether it worked. */
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      return true;
    } catch {
      setState("failed");
      return false;
    }
  }

  return { state, copy };
}
