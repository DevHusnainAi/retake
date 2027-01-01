import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { getUser } from "@/lib/supabase/server";
import { Forget } from "../delete-account";

export const metadata: Metadata = { title: "Account deleted · Retake" };

/** Where someone lands after deleting their account. */
export default async function DeletedPage() {
  if (await getUser()) redirect("/");
  return (
    <LightPage>
      <main className={light.message}>
        <h1>Your account is deleted</h1>
        <p>Your videos and your sign-in are gone.</p>
        <Link href="/" className={light.solid}>
          Go to Retake
        </Link>
      </main>
      <Forget />
    </LightPage>
  );
}
