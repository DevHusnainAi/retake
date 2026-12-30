/** Where to go after signing in: only a page of this site. */
export const nextPath = (value: unknown): string =>
  typeof value === "string" && /^(\/[\w-]+)+$/.test(value) ? value : "/";
