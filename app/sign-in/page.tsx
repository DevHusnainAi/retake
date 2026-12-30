import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Header } from "@/app/header";
import { listReports } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { SignIn } from "./sign-in";

export const metadata: Metadata = { title: "Sign in · Retake" };

export default async function SignInPage() {
  const user = await getUser();
  if (user?.email) redirect("/");
  const atRisk = user ? (await listReports()).length : 0;
  return (
    <>
      <Header />
      <main className="col page">
        <h1 className="title mb-8">Sign in</h1>
        <SignIn atRisk={atRisk} />
      </main>
    </>
  );
}
