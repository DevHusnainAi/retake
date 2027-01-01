import styles from "./home.module.css";

/** A browser window around a picture or a video. */
export const Window = ({ children }: { children: React.ReactNode }) => (
  <div className={styles.window}>
    <div className={styles.dots}>
      <i />
      <i />
      <i />
    </div>
    {children}
  </div>
);
