import Link from "next/link";
import { Logo } from "@/app/marks";
import styles from "./account-pages.module.css";
import { Proof } from "./proof";

/** The layout of the account pages: the words and the form on the left, the proof beside them. */
export function Frame({ children, below }: { children: React.ReactNode; /** At the bottom. */ below?: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={styles.left}>
        <Link href="/" className={styles.logo}>
          <Logo />
          Retake
        </Link>
        <main className={styles.main}>{children}</main>
        {below && <p className={styles.guest}>{below}</p>}
      </div>
      <div className={styles.stage}>
        <p>Say it once.</p>
        <Proof />
      </div>
    </div>
  );
}

export const Top = ({ title, about }: { title: string; about: string }) => (
  <div className={styles.top}>
    <h1 className={styles.title}>{title}</h1>
    <p className={styles.about}>{about}</p>
  </div>
);

/** For a guest with bugs who is about to go to another account. */
export function LoseBugs({ count, children }: { count: number; /** What to do about it. */ children?: string }) {
  if (count === 0) return null;
  const [bugs, are, them] = count === 1 ? ["video", "is", "it"] : [`${count} videos`, "are", "them"];
  return (
    <p role="alert" className={styles.note}>
      The {bugs} you made in this browser {are} not kept under an email. If you sign in to another account
      here, you lose {them}.{children && ` ${children}`}
    </p>
  );
}
