import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { filterOf, type Filter } from "@/lib/library-rules";

/** Changes the address without asking the server: the whole list is already here. */
export const goToFilter = (href: string) => window.history.pushState(null, "", href);

/**
 * The filter in the address. Back and forward between filters of the same place stay in the browser
 * too. After a reload Next would ask the server for the older entry, and a filter that is chosen
 * before the answer comes leaves its router waiting for ever.
 */
export function useFilter(workspaceId: string | null): Filter {
  const page = useRef<unknown>(null);
  // What Next keeps in the history about the page that is on the screen.
  useLayoutEffect(() => {
    page.current = window.history.state;
  });

  useEffect(() => {
    const onMove = (event: PopStateEvent) => {
      const { pathname, searchParams, href } = new URL(window.location.href);
      if (pathname !== "/" || searchParams.get("in") !== workspaceId) return;
      event.stopImmediatePropagation();
      // Straight to the browser: the entry now belongs to this page. Then Next hears the address.
      History.prototype.replaceState.call(window.history, page.current, "", href);
      window.history.replaceState(null, "", href);
    };
    // Capturing, to be earlier than Next.
    window.addEventListener("popstate", onMove, { capture: true });
    return () => window.removeEventListener("popstate", onMove, { capture: true });
  }, [workspaceId]);

  return filterOf(useSearchParams().get("show"));
}
