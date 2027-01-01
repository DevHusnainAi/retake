import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EnterForm } from "@/app/account-pages/enter-form";
import { Waiting } from "@/app/account-pages/waiting";
import { whoEnters } from "@/app/account-pages/who-enters";

export const metadata: Metadata = { title: "Sign in · Retake" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const params = await searchParams;
  const { next, atRisk } = await whoEnters(params.next);
  // Where creating an account was before it had its own address.
  if (params.new === "1") redirect(`/sign-up?next=${encodeURIComponent(next)}`);
  return (
    <>
      <Waiting />
      <EnterForm next={next} atRisk={atRisk} />
    </>
  );
}
