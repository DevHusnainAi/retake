import "server-only";
import { videos } from "./reports";
import { stillPath } from "./still-rules";

const SECONDS = 60 * 60;

/** Addresses of the stills of these videos (their storage paths), in the same order. Null where there is none. */
export async function signStills(videoPaths: string[]): Promise<(string | null)[]> {
  if (videoPaths.length === 0) return [];
  const { data, error } = await videos().createSignedUrls(videoPaths.map(stillPath), SECONDS);
  if (error) throw error;
  return data.map(({ signedUrl }) => signedUrl || null);
}
