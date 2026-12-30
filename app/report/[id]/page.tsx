import type { Metadata } from "next";
import { Account } from "@/app/account";
import { getReport } from "@/lib/reports";
import { getStory } from "@/lib/story";
import { getUser } from "@/lib/supabase/server";
import { membershipOf } from "@/lib/workspaces";
import { ReportMissing } from "./missing";
import { ReportView } from "./report-view";

export const metadata: Metadata = { title: "Report · Retake" };

export default async function ReportPage({ params }: PageProps<"/report/[id]">) {
  const { id } = await params;
  const user = await getUser();
  const [found, story, membership] = user
    ? await Promise.all([getReport(id), getStory(id), membershipOf(user)])
    : [];

  if (!user || !found || !story) return <ReportMissing user={user} />;
  return (
    <ReportView key={id} {...found} story={story} signedIn={!!user.email} memberName={membership?.name}>
      <Account user={user} hasReports />
    </ReportView>
  );
}
