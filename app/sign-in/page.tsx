import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Header } from "@/app/header";
import { nextPath } from "@/lib/next-path";
import { listReports } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { SignIn } from "./sign-in";

export const metadata: Metadata = { title: "Sign in · Retake" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const params = await searchParams;
  const next = nextPath(params.next);
  const user = await getUser();
  if (user?.email) redirect(next);
  const atRisk = user ? (await listReports()).length : 0;
  return (
    <>
      <Header />
      <main className="col middle">
        <SignIn next={next} startNew={params.new === "1"} atRisk={atRisk} />
      </main>
    </>
  );
}
