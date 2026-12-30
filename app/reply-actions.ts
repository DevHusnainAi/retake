"use server";

import { refresh } from "next/cache";
import { EXAMPLE } from "@/lib/example";
import { findByLink, reportFor, type Found } from "@/lib/report-access";
import { checkReply, type NewReply } from "@/lib/reply-rules";
import { isId } from "@/lib/report-rules";
import { admin, getUser } from "@/lib/supabase/server";

// Every change to the replies. As in actions.ts, anyone can call these with anything.

type Sent = { saved: true } | { error: string };

async function save(
  report: Found,
  input: unknown,
  from: { link: boolean; memberName?: string },
): Promise<Sent> {
  // An anonymous user has no email.
  if (!(await getUser())?.email) return { error: "Sign in to reply." };
  const reply = checkReply(input, report.recordings, from.memberName);
  if (typeof reply === "string") return { error: reply };
  const { error } = await admin()
    .from("replies")
    .insert({ ...reply, report_id: report.id, from_link: from.link });
  // The limit is in the database, where many replies at once cannot get past it.
  if (error?.code === "54000") return { error: "This report is full. It cannot take more replies." };
  if (error) throw error;
  refresh();
  return { saved: true };
}

/** From someone who is signed in and may see the report. */
export async function replyToReport(reportId: string, reply: NewReply): Promise<Sent> {
  const { report, name } = await reportFor("see", reportId);
  return save(report, reply, { link: false, memberName: name });
}

/** From anyone who is signed in and has the link, under the name they typed. */
export async function replyToLink(token: string, reply: NewReply): Promise<Sent> {
  // The home page's example has a public token.
  const report = token === EXAMPLE ? null : await findByLink(token);
  return report
    ? save(report, reply, { link: true })
    : { error: "This link does not work any more." };
}

export async function deleteReply(reportId: string, replyId: string): Promise<void> {
  await reportFor("manage", reportId);
  if (!isId(replyId)) throw new Error("No such reply");
  const { error } = await admin().from("replies").delete().eq("id", replyId).eq("report_id", reportId);
  if (error) throw error;
  refresh();
}
