import { Icon } from "@/app/icons";
import styles from "./row.module.css";

/** What is in every row: what it is, and a few quiet words at the end. */
export const RowWords = ({ title, says }: { title: string; says?: string }) => (
  <>
    <h2>{title}</h2>
    <span dir="auto" className={styles.says}>
      {says}
    </span>
    <Icon name="go" className={styles.arrow} />
  </>
);

/** One line, which opens when it is pressed. Only one of them is open. */
export const OpenRow = ({
  title,
  says,
  about,
  children,
}: {
  title: string;
  says: string;
  about: string;
  children: React.ReactNode;
}) => (
  <details name="settings" aria-label={title}>
    <summary className={styles.row}>
      <RowWords title={title} says={says} />
    </summary>
    <div className={styles.open}>
      <p>{about}</p>
      <div>{children}</div>
    </div>
  </details>
);
