"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { markSeen } from "@/lib/seen";

/** Remembers each visit of a video, also how long it took: a comment that came in meanwhile was seen too. */
export function Visits() {
  const id = usePathname().match(/^\/report\/([^/]+)$/)?.[1];
  useEffect(() => {
    if (!id) return;
    const mark = () => markSeen(id);
    mark();
    addEventListener("pagehide", mark);
    return () => {
      removeEventListener("pagehide", mark);
      mark();
    };
  }, [id]);
  return null;
}
