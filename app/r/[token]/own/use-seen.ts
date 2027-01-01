import { useEffect } from "react";
import { markSeen } from "@/lib/seen";

/** Remembers this visit of a video, also how long it took: a comment that came in meanwhile was seen too. */
export function useSeen(reportId: string) {
  useEffect(() => {
    const mark = () => markSeen(reportId);
    mark();
    addEventListener("pagehide", mark);
    return () => {
      removeEventListener("pagehide", mark);
      mark();
    };
  }, [reportId]);
}
