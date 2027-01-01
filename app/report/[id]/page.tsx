import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OwnVideo } from "@/app/r/[token]/own/own-video";
import { getReport } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { ReportMissing } from "./missing";

export const metadata: Metadata = { title: "Video · Retake" };

/** The old address of a video for whoever made it. Its page is the link itself, and only without a link it is here. */
export default async function ReportPage({ params }: PageProps<"/report/[id]">) {
  const { id } = await params;
  const user = await getUser();
  const found = user && (await getReport(id));
  if (!found) return <ReportMissing user={user} />;
  if (found.report.linkOn) redirect(`/r/${found.report.shareToken}`);
  return <OwnVideo user={user} found={found} />;
}
