import css from "./rise.module.css";

/** When a page with a form opens: before sunrise, in the bright morning, or at night. */
export type Hour = "dawn" | "noon" | "night";
const HOURS: Hour[] = ["dawn", "noon", "night"];

/** The sky of a page with a form. The sun or the moon comes up while the form is filled in, all in CSS. */
export const Rise = () => (
  <div className={css.sky} aria-hidden="true">
    {HOURS.map((hour) => (
      <div key={hour} className={css.air} data-hour={hour} />
    ))}
    <i className={css.stars} />
    <b className={css.sun} />
    {HOURS.map((hour) => (
      <div key={hour} className={css.far} data-hour={hour} />
    ))}
  </div>
);

/** The clouds in front. What rests in the clouds stands between these and the sky. */
export const RiseNear = () => (
  <div className={css.sky} aria-hidden="true">
    {HOURS.map((hour) => (
      <div key={hour} className={css.near} data-hour={hour} />
    ))}
  </div>
);
