import type { Metadata } from "next";
import { senderOf } from "@/lib/sender";
import { getUser } from "@/lib/supabase/server";
import type { Sender } from "@/lib/types";
import { hasVideos } from "@/lib/reports";
import { membershipOf } from "@/lib/workspaces";
import { Editor } from "./editor";

export const metadata: Metadata = { title: "Your recording · Retake" };

/** Who the videos of this account are from. Without an answer the recording opens all the same. */
async function readSender(): Promise<Sender | null> {
  try {
    const user = await getUser();
    return user && (await senderOf(user.id, (await membershipOf(user))?.name));
  } catch (error) {
    console.error(error);
    return null;
  }
}

export default async function EditPage({ params, searchParams }: PageProps<"/edit/[draftId]">) {
  const { draftId } = await params;
  const { ended } = await searchParams;
  return (
    <Editor
      key={draftId}
      draftId={draftId}
      sender={await readSender()}
      videos={await hasVideos()}
      ended={typeof ended === "string" ? ended : undefined}
    />
  );
}
