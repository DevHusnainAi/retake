import type { Metadata } from "next";
import { RetakeRecorder } from "./retake-recorder";

export const metadata: Metadata = { title: "Record a retake · Retake" };

export default async function RetakePage({ params }: PageProps<"/report/[id]/retake">) {
  const { id } = await params;
  return <RetakeRecorder reportId={id} />;
}
