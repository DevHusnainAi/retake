import styles from "./account-pages.module.css";

/** The one button of a form. While it works it says so and cannot be pressed again. */
export const Go = ({ busy, disabled, children }: { busy: boolean; disabled?: boolean; children: React.ReactNode }) => (
  <button type="submit" className={styles.go} disabled={busy || disabled} aria-busy={busy || undefined}>
    {children}
  </button>
);
