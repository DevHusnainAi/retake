"use server";

import { refresh } from "next/cache";
import { deleteKey, newKey } from "@/lib/agent-keys";
import { MAX_KEY_NAME } from "@/lib/agent-rules";
import { cleanLine } from "@/lib/reply-rules";
import { isId } from "@/lib/report-rules";
import { getUser } from "@/lib/supabase/server";

// The keys of coding agents. Anyone can call these with anything.

const SIGNED_OUT = { error: "You are signed out. Reload the page and sign in again." };

/** The only time that anybody gets the key. */
export async function createKey(form: FormData): Promise<{ id: string; key: string } | { error: string }> {
  const user = await getUser();
  if (!user?.email) return SIGNED_OUT;
  const name = cleanLine(form.get("key-name"), MAX_KEY_NAME);
  if (!name) return { error: `Enter a name of up to ${MAX_KEY_NAME} characters.` };
  const made = await newKey(user, name);
  if (!made) return { error: "You have 10 keys. Remove one first." };
  refresh();
  return made;
}

export async function removeKey(id: string): Promise<void> {
  const user = await getUser();
  if (!user?.email) throw new Error("Signed out");
  if (!isId(id)) throw new Error("No such key");
  await deleteKey(user, id);
  refresh();
}
