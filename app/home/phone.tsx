import css from "./phone.module.css";

/** Maya's phone, with the video on it. */
export const Phone = () => (
  // eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small
  <img src="/landing/phone.webp" width={780} height={1560} alt="" className={css.phone} />
);
