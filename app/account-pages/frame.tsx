import Link from "next/link";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import styles from "./account-pages.module.css";

/** The layout of the account pages: one sky before sunrise. Every field that is filled in brings the sun up, in CSS. */
export const Frame = ({
  actions = (
    <Link href="/record" className={light.quiet}>
      <span>
        Record<span className={light.wideOnly}> without an account</span>
      </span>
    </Link>
  ),
  children,
}: {
  /** At the end of the top bar. */
  actions?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <LightPage rises actions={actions}>
    <main className={styles.page}>{children}</main>
  </LightPage>
);

/** The white card with the form. */
export const Sheet = ({ children }: { children: React.ReactNode }) => (
  <div className={styles.sheet}>{children}</div>
);

export const Top = ({ title, about }: { title: string; about: string }) => (
  <div className={styles.top}>
    <h1 className={styles.title} data-long={title.length > 20 || undefined}>
      {title}
    </h1>
    <p className={styles.about}>{about}</p>
  </div>
);

/** For a guest with bugs who is about to go to another account. */
export function LoseBugs({
  count,
  children,
}: {
  count: number;
  /** What to do about it. */ children?: string;
}) {
  if (count === 0) return null;
  const [bugs, are, them] = count === 1 ? ["video", "is", "it"] : [`${count} videos`, "are", "them"];
  return (
    <p role="alert" className={styles.note}>
      The {bugs} you made in this browser {are} not kept under an email. If you sign in to another account
      here, you lose {them}.{children && ` ${children}`}
    </p>
  );
}
