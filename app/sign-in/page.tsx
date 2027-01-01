import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import styles from "@/app/account-pages/account-pages.module.css";
import { Frame } from "@/app/account-pages/frame";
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
    <Frame
      below={
        <>
          Just want to try it?{" "}
          <Link href="/record" className={styles.link}>
            Record a video without an account
          </Link>
        </>
      }
    >
      <SignIn next={next} startNew={params.new === "1"} atRisk={atRisk} />
    </Frame>
  );
}
