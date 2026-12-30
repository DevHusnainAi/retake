import type { Metadata } from "next";
import { Header } from "@/app/header";
import { Card, LoseBugs } from "@/app/sign-in/card";
import { listReports } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { ChoosePassword } from "./new-password";

export const metadata: Metadata = { title: "New password · Retake" };

/** Where the link in the email goes. */
export default async function NewPasswordPage() {
  const user = await getUser();
  const atRisk = user && !user.email ? (await listReports()).length : 0;
  return (
    <>
      <Header />
      <main className="col middle">
        <Card title="Choose a new password" about="Your other devices are signed out within an hour.">
          <LoseBugs count={atRisk} />
          <ChoosePassword />
        </Card>
      </main>
    </>
  );
}
