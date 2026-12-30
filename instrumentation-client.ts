import { MOVED } from "./lib/moved";

// Runs before Next starts. The browser calls listeners on the window in the order they were added, so
// only here can the library hear of Back and forward first, and keep them from Next's router.
window.addEventListener("popstate", (event) => {
  const isTaken = !window.dispatchEvent(new Event(MOVED, { cancelable: true }));
  if (isTaken) event.stopImmediatePropagation();
});
