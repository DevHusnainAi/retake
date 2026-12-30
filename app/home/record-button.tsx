import Link from "next/link";
import styles from "./home.module.css";

export const RecordButton = ({ small = false }: { small?: boolean }) => (
  <Link className={`${styles.button} ${styles.primary} ${small ? styles.small : ""}`} href="/record">
    <i className={styles.dot} />
    Record a bug
  </Link>
);
