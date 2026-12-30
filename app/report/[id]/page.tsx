import type { Metadata } from "next";
import { Account } from "@/app/account";
import { accountName } from "@/lib/account-name";
import { getReport } from "@/lib/reports";
import { getStory } from "@/lib/story";
import { getUser } from "@/lib/supabase/server";
import { membershipOf } from "@/lib/workspaces";
import { ReportMissing } from "./missing";
import { ReportView } from "./report-view";

export const metadata: Metadata = { title: "Bug · Retake" };

export default async function ReportPage({ params }: PageProps<"/report/[id]">) {
  const { id } = await params;
  const user = await getUser();
  const [found, story, membership, name] = user
    ? await Promise.all([getReport(id), getStory(id), membershipOf(user), user.email ? accountName(user) : undefined])
    : [];

  if (!user || !found || !story) return <ReportMissing user={user} />;
  return (
    <ReportView key={id} {...found} story={story} signedIn={!!user.email} name={membership?.name ?? name} canRename={!membership}>
      <Account user={user} hasReports />
    </ReportView>
  );
}
