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

const MAX_BYTES = 1_500_000;

/** The stills of these videos as base64, in the same order. Null for one that is missing, slow or no picture. */
export const loadStills = async (videoPaths: string[]) => Promise.all((await signStills(videoPaths)).map(load));

async function load(address: string | null): Promise<string | null> {
  if (!address) return null;
  try {
    const response = await fetch(address, { signal: AbortSignal.timeout(3000), cache: "no-store" });
    if (!response.ok || Number(response.headers.get("content-length")) > MAX_BYTES) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    // Browsers upload these, so it can be anything. A JPEG starts like this.
    const isPicture = bytes.length <= MAX_BYTES && bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    return isPicture ? bytes.toString("base64") : null;
  } catch (error) {
    console.error(error);
    return null;
  }
}
