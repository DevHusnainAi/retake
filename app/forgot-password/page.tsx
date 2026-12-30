import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/app/header";
import { SettingsForm } from "@/app/settings/form";
import { Card } from "@/app/sign-in/card";
import { sendLink } from "./actions";

export const metadata: Metadata = { title: "Forgot password · Retake" };

export default function ForgotPasswordPage() {
  return (
    <>
      <Header />
      <main className="col middle">
        <Card title="Forgot password" about="We email you a link to choose a new one.">
          <SettingsForm
            name="Forgot password"
            action={sendLink}
            label="Send the link"
            busyLabel="Sending…"
            primary
            done="If this email has an account, a link is on its way. If nothing comes in a few minutes, look in your spam folder or send it again."
          >
            <label className="font-bold">
              Email
              <input name="email" type="email" required autoComplete="email" className="field mt-1.5 block w-full" />
            </label>
          </SettingsForm>
          <p className="mt-5 border-t border-line pt-3 text-center">
            <Link href="/sign-in" className="link">
              Back to sign in
            </Link>
          </p>
        </Card>
      </main>
    </>
  );
}
