import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveUpdates } from "@/app/live-updates";
import { size } from "@/app/preview/frame";
import { accountName } from "@/lib/account-name";
import { EXAMPLE } from "@/lib/example";
import { STATUS_TEXT } from "@/lib/report-rules";
import { findShared, getSharedReport } from "@/lib/reports";
import { getSharedStory, versionOf } from "@/lib/story";
import { getUser } from "@/lib/supabase/server";
import { SharedReportView } from "./shared-report";

export async function generateMetadata({ params }: PageProps<"/r/[token]">): Promise<Metadata> {
  const { token } = await params;
  const robots = { index: false };
  const shared = await findShared(token);
  if (!shared) return { robots }; // the rest is Retake's own, from the layout

  const { title, status, retake, retakes } = shared;
  const watch = retake ? "Watch before and after side by side." : "Watch the bug and jump to each step.";
  const description = `${STATUS_TEXT[status]}. ${watch}`;
  // Slack keeps a picture by its address, so a new status or retake needs a new one.
  const url = `/r/${token}/preview?v=${status}-${retakes.length}`;
  return {
    title: `${title} · Retake`,
    description,
    robots,
    openGraph: { title, description, siteName: "Retake", images: [{ url, ...size, alt: "Before and after" }] },
  };
}

/** What the developer sees. No account, only the link. A reply needs one. */
export default async function SharePage({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  const user = await getUser();
  const [shared, story, name] = await Promise.all([
    getSharedReport(token),
    getSharedStory(token),
    user?.email ? accountName(user) : undefined,
  ]);
  if (!shared || !story) notFound();
  return (
    <>
      <SharedReportView token={token} story={story} signedIn={!!user?.email} name={name} {...shared} />
      {token !== EXAMPLE && (
        <LiveUpdates path={`/r/${token}`} gone="This link was turned off, or the bug was deleted." {...versionOf(story)} />
      )}
    </>
  );
}
