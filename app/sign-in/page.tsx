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
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <Header />
      <main className="pt-2">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">Sign in</h1>
        <SignIn atRisk={atRisk} />
      </main>
    </div>
  );
}
