"use server";

import { reportFor } from "@/lib/report-access";
import { cleanLine } from "@/lib/reply-rules";
import { MAX_NAME } from "@/lib/report-rules";
import { saveSender } from "@/lib/sender";
import { getUser } from "@/lib/supabase/server";

/** The browser makes it 192 pixels wide, which is a few kilobytes. */
const MAX_PHOTO = 100_000;

/** Who the videos of this account are from. Anyone can call this with anything. */
export async function setSender(form: FormData): Promise<{ saved: true; noPhoto?: boolean } | { error: string }> {
  const user = await getUser();
  if (!user) return { error: "You are signed out. Reload the page and try again." };
  const name = cleanLine(form.get("name"), MAX_NAME);
  if (!name) return { error: `Enter a name of up to ${MAX_NAME} characters.` };
  const file = form.get("photo");
  let photo: Uint8Array | undefined;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_PHOTO) return { error: "This photo is too big." };
    photo = new Uint8Array(await file.arrayBuffer());
    // What it says it is does not count. A JPEG starts with these three bytes.
    if (photo[0] !== 0xff || photo[1] !== 0xd8 || photo[2] !== 0xff) return { error: "This photo cannot be used." };
  }
  return { saved: true, noPhoto: !(await saveSender(user, name, photo)) };
}

/** The share link's token, for someone who may see the video. Null while the link is off. */
export async function linkOf(reportId: string): Promise<string | null> {
  const { report } = await reportFor("see", reportId);
  return report.link_on ? report.share_token : null;
}
