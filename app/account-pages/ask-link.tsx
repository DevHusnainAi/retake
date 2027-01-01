"use client";

import { useEffect, useRef, useState } from "react";
import { sendLink } from "@/app/(account)/forgot-password/actions";
import styles from "./account-pages.module.css";
import { AnswerForm } from "./answer-form";
import { EmailField } from "./fields";
import { useInView } from "./use-in-view";

/** Supabase sends one link a minute to an email, and says nothing when it does not. */
const WAIT = 60;

/** Asks for the email and sends the link for a new password. Then the card says where to look. */
export function AskLink({ label, children }: { label: string; /** Below the form. */ children?: React.ReactNode }) {
  const [sent, setSent] = useState<{ to: string; at: number }>();

  async function send(form: FormData) {
    const answer = await sendLink(form);
    if ("saved" in answer) setSent({ to: String(form.get("email")).trim(), at: Date.now() });
    return answer;
  }

  return sent ? <Sent key={sent.at} to={sent.to} send={send} onOther={() => setSent(undefined)} /> : <Ask label={label} send={send}>{children}</Ask>;
}

type Send = (form: FormData) => ReturnType<typeof sendLink>;

function Ask({ label, send, children }: { label: string; send: Send; children?: React.ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  useInView(form);
  return (
    <>
      <AnswerForm ref={form} name="Forgot password" action={send} label={label} busyLabel="Sending…">
        <EmailField />
      </AnswerForm>
      {children}
    </>
  );
}

function Sent({ to, send, onOther }: { to: string; send: Send; onOther(): void }) {
  const title = useRef<HTMLHeadingElement>(null);
  const [left, setLeft] = useState(WAIT);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    // By the clock, because a browser slows the timers of a tab that nobody looks at.
    const until = Date.now() + WAIT * 1000;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div data-sent className={styles.sent}>
      <h2 ref={title} tabIndex={-1}>
        Check your email.
      </h2>
      <p>
        If <b>{to}</b> has an account, a link is on its way. It can also land in your spam folder.
      </p>
      <AnswerForm name="Send again" action={send} label={left > 0 ? `Send again in ${left} s` : "Send again"} busyLabel="Sending…" disabled={left > 0}>
        <input type="hidden" name="email" value={to} />
      </AnswerForm>
      <p className={styles.swap}>
        <button type="button" className={styles.link} onClick={onOther}>
          Use another email
        </button>
      </p>
    </div>
  );
}
