// The time of the day, as the sky and the greeting show it. The server does not know it, so a small script in the
// page asks before anything is drawn. The first two functions stand on their own: their text is part of that script.

/** What the sky looks like at this time of the day, in minutes. */
export function skyAt(minutes: number) {
  if (minutes < 5 * 60) return "night";
  if (minutes < 9 * 60) return "dawn";
  if (minutes < 17 * 60) return "noon";
  if (minutes < 20.5 * 60) return "dusk";
  return "night";
}

/** The word after "Good". */
export function dayAt(minutes: number) {
  if (minutes < 5 * 60 || minutes >= 22 * 60) return "night";
  if (minutes < 12 * 60) return "morning";
  if (minutes < 18 * 60) return "afternoon";
  return "evening";
}

/** Writes both on <html>, where the CSS reads them. */
export function setSky() {
  const now = new Date();
  const at = now.getHours() * 60 + now.getMinutes();
  Object.assign(document.documentElement.dataset, { sky: skyAt(at), day: dayAt(at) });
}

/** The same as text, for a script that runs before the first paint, so that nobody sees a wrong sky. */
export const SET_SKY = `{const now=new Date(),at=now.getHours()*60+now.getMinutes();Object.assign(document.documentElement.dataset,{sky:(${skyAt})(at),day:(${dayAt})(at)})}`;
