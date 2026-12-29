import type { Metadata } from "next";
import { Recorder } from "@/app/record/recorder";
import { getUser } from "@/lib/supabase/server";
import { getReport } from "@/lib/reports";
import { ReportMissing } from "../missing";

export const metadata: Metadata = { title: "Record a retake · Retake" };

export default async function RetakePage({ params }: PageProps<"/report/[id]/retake">) {
  const { id } = await params;
  const user = await getUser();
  const found = user && (await getReport(id));
  if (!found) return <ReportMissing user={user} />;
  const { report, bug } = found;
  return <Recorder original={{ reportId: report.id, title: report.title, steps: bug.steps }} />;
}
