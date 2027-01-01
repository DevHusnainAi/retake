import type { Metadata } from "next";
import { EnterForm } from "@/app/account-pages/enter-form";
import { Reasons } from "@/app/account-pages/reasons";
import { whoEnters } from "@/app/account-pages/who-enters";

export const metadata: Metadata = { title: "Create an account · Retake" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const { next, atRisk } = await whoEnters((await searchParams).next);
  return <EnterForm isNew next={next} atRisk={atRisk} beside={<Reasons />} />;
}
