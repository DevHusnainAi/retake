import type { Metadata } from "next";
import { isId } from "@/lib/report-rules";
import { hasVideos } from "@/lib/reports";
import { Studio } from "./studio";

export const metadata: Metadata = { title: "Record a video · Retake" };

export default async function RecordPage({ searchParams }: PageProps<"/record">) {
  const { workspace } = await searchParams;
  return <Studio workspaceId={isId(workspace) ? workspace : undefined} videos={await hasVideos()} />;
}
