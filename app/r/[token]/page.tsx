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
import { Watch } from "./watch";

export async function generateMetadata({ params }: PageProps<"/r/[token]">): Promise<Metadata> {
  const { token } = await params;
  const robots = { index: false };
  const shared = await findShared(token);
  if (!shared) return { robots }; // the rest is Retake's own, from the layout

  const { title, status, retake, retakes } = shared;
  const description = retake
    ? `${STATUS_TEXT[status]}. Watch before and after side by side.`
    : "Watch the video and leave a comment. No account needed.";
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
  if (!shared.retake) {
    return (
      <Watch token={token} title={shared.title} video={shared.bug} createdAt={story.createdAt} saved={story.replies} name={name} sender={shared.sender}>
        <LiveUpdates path={`/r/${token}`} gone="This link was turned off, or the video was deleted." {...versionOf(story)} />
      </Watch>
    );
  }
  return (
    <>
      {token !== EXAMPLE && (
        <LiveUpdates path={`/r/${token}`} gone="This link was turned off, or the video was deleted." {...versionOf(story)} />
      )}
      <SharedReportView token={token} story={story} user={user} name={name} {...shared} />
    </>
  );
}
