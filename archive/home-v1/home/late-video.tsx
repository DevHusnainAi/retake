"use client";

import type { RefObject } from "react";
import { useSeen } from "./motion";

/** A silent video. It and its picture load when it is about to come into the window. */
export function LateVideo({
  ref,
  poster,
  ...props
}: React.ComponentProps<"video"> & { ref: RefObject<HTMLVideoElement | null> }) {
  const near = useSeen(ref, { rootMargin: "400px 0px", once: true });
  return (
    <video ref={ref} poster={near ? poster : undefined} preload={near ? "auto" : "none"} muted playsInline {...props} />
  );
}
