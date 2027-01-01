import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createHash } from "node:crypto";
import { LiveUpdates } from "@/app/live-updates";
import { size } from "@/app/preview/frame";
import { accountName } from "@/lib/account-name";
import { EXAMPLE } from "@/lib/example";
import { STATUS_WORDS } from "@/lib/report-rules";
import { findShared, getOwnByToken, getSharedReport } from "@/lib/reports";
import { getSharedStory, versionOf } from "@/lib/story";
import { getUser } from "@/lib/supabase/server";
import { OwnVideo } from "./own/own-video";
import { SharedReportView } from "./shared-report";

const shortHash = (text: string) => createHash("sha256").update(text).digest("base64url").slice(0, 8);

export async function generateMetadata({ params }: PageProps<"/r/[token]">): Promise<Metadata> {
  const { token } = await params;
  const robots = { index: false };
  const shared = await findShared(token);
  if (!shared) return { robots }; // the rest is Retake's own, from the layout

  const { title, status, retake, retakes } = shared;
  const description = retake
    ? `${STATUS_WORDS[status]}. Watch before and after in one player.`
    : "Watch the video and leave a comment. No account needed.";
  // Slack keeps a picture by its address, so a new title, status or retake needs a new one.
  const url = `/r/${token}/preview?v=${status}-${retakes.length}-${shortHash(title)}`;
  return {
    title: `${title} · Retake`,
    description,
    robots,
    openGraph: { title, description, siteName: "Retake", images: [{ url, ...size, alt: "Before and after" }] },
  };
}

/** One video, one page. Whoever made it can do more here, and the session of their browser says who that is. */
export default async function SharePage({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  const user = await getUser();
  const own = user && (await getOwnByToken(token));
  // Their link is off. They still have the video, under its other address.
  if (own && !own.report.linkOn) redirect(`/report/${own.report.id}`);
  if (own) return <OwnVideo user={user} found={own} />;

  const [shared, story, name] = await Promise.all([
    getSharedReport(token),
    getSharedStory(token),
    user?.email ? accountName(user) : undefined,
  ]);
  if (!shared || !story) notFound();
  return (
    <SharedReportView token={token} story={story} name={name} {...shared}>
      {token !== EXAMPLE && (
        <LiveUpdates path={`/r/${token}`} gone="This link was turned off, or the video was deleted." {...versionOf(story)} />
      )}
    </SharedReportView>
  );
}
