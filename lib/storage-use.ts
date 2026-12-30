import "server-only";
import { UPLOAD_COUNTS_MS } from "./storage-rules";
import { videos } from "./reports";
import { admin } from "./supabase/server";

/** The bytes that someone's files take. What counts is in the function in supabase/migrations. */
export async function usedBy(owner: string): Promise<number> {
  const { data, error } = await admin().rpc("storage_used", { for_user: owner });
  if (error) throw error;
  return data;
}

/** The size of a video that has just arrived, or 0. An old one does not count as used any more, so it
 * cannot be saved either. It has to be uploaded again. */
export async function arrived(path: string): Promise<number> {
  const { data } = await videos().info(path);
  const written = Date.parse(data?.lastModified ?? data?.createdAt ?? "");
  return data?.size && Date.now() - written < UPLOAD_COUNTS_MS ? data.size : 0;
}
