import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { MOVED } from "@/lib/moved";

// The whole list is already here, so a filter only changes the address. Next's router must not hear of
// it: after a reload it asks the server about every older address, and a filter that is chosen before
// the answer comes leaves it waiting for ever. So these go past its own pushState and replaceState.
const { pushState, replaceState } = typeof window === "undefined" ? ({} as History) : History.prototype;
const CHANGED = "filter";

/** Changes the address without asking the server. `replace` keeps "back" where it was, for each letter of a search. */
export function goToFilter(href: string, replace = false) {
  (replace ? replaceState : pushState).call(window.history, window.history.state, "", href);
  window.dispatchEvent(new Event(CHANGED));
}

/** What the address asks for. Back and forward between filters of the same place stay in the browser too. */
export function useQuery(workspaceId: string | null): URLSearchParams {
  const params = useSearchParams();
  /** Chosen since Next last changed the address. */
  const [chosen, setChosen] = useState<{ since: typeof params; query: URLSearchParams } | null>(null);
  const page = useRef<unknown>(null);
  // What Next keeps in the history about the page that is on the screen.
  useLayoutEffect(() => {
    page.current = window.history.state;
  });

  useLayoutEffect(() => {
    const read = () => setChosen({ since: params, query: new URLSearchParams(window.location.search) });
    const onMove = (event: Event) => {
      const { pathname, searchParams, href } = new URL(window.location.href);
      if (pathname !== "/" || searchParams.get("in") !== workspaceId) return;
      event.preventDefault();
      // The entry now belongs to this page.
      replaceState.call(window.history, page.current, "", href);
      read();
    };
    window.addEventListener(CHANGED, read);
    window.addEventListener(MOVED, onMove);
    return () => {
      window.removeEventListener(CHANGED, read);
      window.removeEventListener(MOVED, onMove);
    };
  }, [params, workspaceId]);

  return chosen?.since === params ? chosen.query : params;
}
