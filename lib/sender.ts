import "server-only";
import { rename } from "./account-name";
import { cleanText, MAX_NAME } from "./report-rules";
import { admin, type User } from "./supabase/server";
import type { Sender } from "./types";

// The name and photo beside a video. Everyone with the link sees them, so only what its owner typed and
// chose: never the email address of an account.

const HOURS = 6;
/** In the owner's own folder of the private bucket, next to their videos. */
const photoPath = (userId: string) => `${userId}/photo.jpg`;
const files = () => admin().storage.from("videos");

/** Null when this person never gave a name. In a workspace it is the one they had there: `makerName`. */
export async function senderOf(userId: string, makerName?: string | null): Promise<Sender | null> {
  const { data, error } = await admin().auth.admin.getUserById(userId);
  if (error) {
    // The video can be watched all the same.
    console.error(error);
    return makerName ? { name: makerName, photo: null } : null;
  }
  const { name: typed, photo } = data.user.user_metadata;
  const name = makerName ?? cleanText(typed, MAX_NAME);
  if (!name) return null;
  const signed = photo ? await files().createSignedUrl(photoPath(userId), HOURS * 3600) : null;
  return { name, photo: signed?.data?.signedUrl ?? null };
}

/** The photos of several people at once, for those who have one. */
export async function photosOf(userIds: string[]): Promise<Record<string, string>> {
  const { data, error } = await files().createSignedUrls(userIds.map(photoPath), HOURS * 3600);
  // They are there all the same, with the first letter of their name.
  if (error) console.error(error);
  return Object.fromEntries((data ?? []).flatMap(({ signedUrl }, i) => (signedUrl ? [[userIds[i], signedUrl]] : [])));
}

/** `photo` is a checked JPEG. Without one the old photo stays. Resolves to whether everything was saved. */
export async function saveSender(user: User, name: string, photo?: Uint8Array): Promise<boolean> {
  await rename(user, name);
  if (!photo) return true;
  const { error } = await files().upload(photoPath(user.id), photo, { contentType: "image/jpeg", upsert: true });
  // The video can be shared all the same, with the first letter of the name.
  if (error) {
    console.error(error);
    return false;
  }
  const saved = await admin().auth.admin.updateUserById(user.id, { user_metadata: { photo: true } });
  if (saved.error) throw saved.error;
  return true;
}
