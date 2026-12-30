import type { Metadata } from "next";
import { isId } from "@/lib/report-rules";
import { Recorder } from "./recorder";

export const metadata: Metadata = { title: "Record a bug · Retake" };

export default async function RecordPage({ searchParams }: PageProps<"/record">) {
  const { workspace } = await searchParams;
  return <Recorder workspaceId={isId(workspace) ? workspace : undefined} />;
}
