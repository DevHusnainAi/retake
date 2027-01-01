import { AccountButton } from "@/app/account-button";
import { Shell } from "@/app/light/shell";
import shell from "@/app/light/shell.module.css";
import styles from "./place.module.css";

/** A page of white panels below one big title in the sky: the settings and the workspace. */
export const Place = ({
  title,
  says,
  account,
  children,
}: {
  title: string;
  /** In the sky, between the title and the first panel. */
  says?: React.ReactNode;
  account: React.ComponentProps<typeof AccountButton>;
  children: React.ReactNode;
}) => (
  <Shell account={<AccountButton {...account} onSky />}>
    <main className={styles.place}>
      <h1 dir="auto" className={`${shell.line} ${styles.title}`} data-long={title.length > 20 || undefined}>
        {title}
      </h1>
      {says ? <div className={`${shell.on} ${styles.says}`}>{says}</div> : <div className={styles.space} />}
      <div className={styles.column}>{children}</div>
    </main>
  </Shell>
);
