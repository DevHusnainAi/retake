import css from "./scene.module.css";

/** A part of the page below the day, with its own sky and the clouds at the end of it. */
export const Scene = ({
  time,
  className,
  children,
  ...section
}: { time: "dawn" | "noon" } & React.ComponentProps<"section">) => (
  <section className={`${css.scene} ${className}`} data-time={time} {...section}>
    <div className={css.under}>{children}</div>
    <i className={css.clouds} data-drift="0.015" aria-hidden="true" />
  </section>
);
