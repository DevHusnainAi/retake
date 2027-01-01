import { Icon, type IconName } from "@/app/icons";
import styles from "./row.module.css";

/** What is in every row: what it is, and a few quiet words at the end. */
export const RowWords = ({ title, says, icon = "go" }: { title: string; says?: string; icon?: IconName }) => (
  <>
    <h2>{title}</h2>
    <span dir="auto" className={styles.says}>
      {says}
    </span>
    <Icon name={icon} className={styles.arrow} />
  </>
);

/** One line, which opens when it is pressed. Only one of them is open. */
export const OpenRow = ({
  title,
  says,
  about,
  below,
  children,
}: {
  title: string;
  says: string;
  about?: string;
  /** Under those words. */
  below?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <details name="settings" aria-label={title}>
    <summary className={styles.row}>
      <RowWords title={title} says={says} icon="open" />
    </summary>
    <div className={styles.open}>
      <div>
        {about && <p>{about}</p>}
        {below}
      </div>
      <div>{children}</div>
    </div>
  </details>
);
