import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { size } from "@/app/preview/frame";
import { STATUS_TEXT } from "@/lib/report-rules";
import { findShared, getSharedReport } from "@/lib/reports";
import { SharedReportView } from "./shared-report";

export async function generateMetadata({ params }: PageProps<"/r/[token]">): Promise<Metadata> {
  const { token } = await params;
  const robots = { index: false };
  const shared = await findShared(token);
  if (!shared) return { robots }; // the rest is Retake's own, from the layout

  const { title, status, retake, retakeCount } = shared;
  const watch = retake ? "Watch before and after side by side." : "Watch the bug and jump to each step.";
  const description = `${STATUS_TEXT[status]}. ${watch}`;
  // Slack keeps a picture by its address, so a new status or retake needs a new one.
  const url = `/r/${token}/preview?v=${status}-${retakeCount}`;
  return {
    title: `${title} · Retake`,
    description,
    robots,
    openGraph: { title, description, siteName: "Retake", images: [{ url, ...size, alt: "Before and after" }] },
  };
}

/** What the developer sees. No account, only the link. */
export default async function SharePage({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  const shared = await getSharedReport(token);
  if (!shared) notFound();
  return <SharedReportView token={token} {...shared} />;
}
