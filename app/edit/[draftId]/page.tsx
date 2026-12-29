import type { Metadata } from "next";
import { Editor } from "./editor";

export const metadata: Metadata = { title: "Mark the steps · Retake" };

export default async function EditPage({ params, searchParams }: PageProps<"/edit/[draftId]">) {
  const { draftId } = await params;
  const { ended } = await searchParams;
  return <Editor key={draftId} draftId={draftId} ended={typeof ended === "string" ? ended : undefined} />;
}
