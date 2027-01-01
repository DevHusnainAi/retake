import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/app/account-pages/account-pages.module.css";
import { AnswerForm } from "@/app/account-pages/answer-form";
import { EmailField } from "@/app/account-pages/fields";
import { Frame, Sheet, Top } from "@/app/account-pages/frame";
import { sendLink } from "./actions";

export const metadata: Metadata = { title: "Forgot password · Retake" };

export default function ForgotPasswordPage() {
  return (
    <Frame>
      <Top title="It happens." about="We email you a link to choose a new one." />
      <Sheet>
        <AnswerForm
          name="Forgot password"
          action={sendLink}
          label="Send the link"
          busyLabel="Sending…"
          done="If this email has an account, a link is on its way. If nothing comes in a few minutes, look in your spam folder or send it again."
        >
          <EmailField />
        </AnswerForm>
        <p className={styles.swap}>
          <Link href="/sign-in" className={styles.link}>
            Back to sign in
          </Link>
        </p>
      </Sheet>
    </Frame>
  );
}
