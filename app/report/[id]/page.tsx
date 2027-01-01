import type { Metadata } from "next";
import { AccountButton } from "@/app/account-button";
import { LiveUpdates } from "@/app/live-updates";
import { accountName } from "@/lib/account-name";
import { getReport } from "@/lib/reports";
import { getStory, versionOf } from "@/lib/story";
import { getUser } from "@/lib/supabase/server";
import { membershipOf } from "@/lib/workspaces";
import { ReportMissing } from "./missing";
import { ReportView } from "./report-view";

export const metadata: Metadata = { title: "Video · Retake" };

export default async function ReportPage({ params }: PageProps<"/report/[id]">) {
  const { id } = await params;
  const user = await getUser();
  const [found, story, membership, name] = user
    ? await Promise.all([getReport(id), getStory(id), membershipOf(user), user.email ? accountName(user) : undefined])
    : [];

  if (!user || !found || !story) return <ReportMissing user={user} />;
  return (
    <ReportView
      key={id}
      {...found}
      story={story}
      signedIn={!!user.email}
      name={membership?.name ?? name}
      above={
        <LiveUpdates path={`/report/${id}`} gone="This video was deleted, or you can’t open it any more." {...versionOf(story)} />
      }
    >
      <AccountButton user={user} name={membership?.name ?? name} />
    </ReportView>
  );
}
