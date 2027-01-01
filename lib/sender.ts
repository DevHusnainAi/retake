import "server-only";
import { cleanText, MAX_NAME } from "./report-rules";
import { admin, type User } from "./supabase/server";
import type { Sender } from "./types";

// The name and photo beside a video. Everyone with the link sees them, so only what its owner typed and
// chose: never the email address of an account.

const HOURS = 6;
/** In the owner's own folder of the private bucket, next to their videos. */
const photoPath = (userId: string) => `${userId}/photo.jpg`;
const files = () => admin().storage.from("videos");

/** Null when this person never gave a name. */
export async function senderOf(userId: string): Promise<Sender | null> {
  const { data, error } = await admin().auth.admin.getUserById(userId);
  if (error) {
    // The video can be watched all the same.
    console.error(error);
    return null;
  }
  const { name: typed, photo } = data.user.user_metadata;
  const name = cleanText(typed, MAX_NAME);
  if (!name) return null;
  const signed = photo ? await files().createSignedUrl(photoPath(userId), HOURS * 3600) : null;
  return { name, photo: signed?.data?.signedUrl ?? null };
}

/** `photo` is a checked JPEG. Without one the old photo stays. */
export async function saveSender(user: User, name: string, photo?: Uint8Array): Promise<void> {
  if (photo) {
    const { error } = await files().upload(photoPath(user.id), photo, { contentType: "image/jpeg", upsert: true });
    if (error) throw error;
  }
  const { error } = await admin().auth.admin.updateUserById(user.id, {
    user_metadata: { name, ...(photo && { photo: true }) },
  });
  if (error) throw error;
}
