import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/app/account-pages/account-pages.module.css";
import { AskLink } from "@/app/account-pages/ask-link";
import { Sheet, Top } from "@/app/account-pages/frame";

export const metadata: Metadata = { title: "Forgot password · Retake" };

export default function ForgotPasswordPage() {
  return (
    <>
      <Top title="Forgot your password?" about="It happens. We email you a link." />
      <Sheet>
        <AskLink label="Send the link">
          <p className={styles.swap}>
            <Link href="/sign-in" className={styles.link}>
              Back to sign in
            </Link>
          </p>
        </AskLink>
      </Sheet>
    </>
  );
}
