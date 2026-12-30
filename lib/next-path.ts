/** Where to go after signing in: only a report or a shared link, never another site. */
export const nextPath = (value: unknown): string =>
  typeof value === "string" && /^\/(r|report)\/[\w-]+$/.test(value) ? value : "/";
