import type { Metadata } from "next";
import { Frame, LoseBugs, Top } from "@/app/account-pages/frame";
import { listReports } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { ChoosePassword } from "./new-password";

export const metadata: Metadata = { title: "New password · Retake" };

/** Where the link in the email goes. */
export default async function NewPasswordPage() {
  const user = await getUser();
  const atRisk = user && !user.email ? (await listReports()).length : 0;
  return (
    <Frame>
      <Top title="Choose a new password" about="Your other devices are signed out within an hour." />
      <LoseBugs count={atRisk}>{`Create an account to keep ${atRisk === 1 ? "it" : "them"}.`}</LoseBugs>
      <ChoosePassword />
    </Frame>
  );
}
