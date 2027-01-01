import Link from "next/link";
import { Logo } from "@/app/marks";
import { initial } from "@/app/r/[token]/people";
import css from "./light.module.css";

/** A page under the sky of the home page, with its top bar. It is the same day: you record at dawn, and it is watched at noon. */
export function LightPage({
  time,
  gone,
  locked = false,
  actions,
  above,
  children,
}: {
  /** "rise" is for a page with a form: the sun comes up while it is filled in. */
  time: "dawn" | "noon" | "rise";
  /** While it records: how much of the time is gone, from 0 to 1. The sun goes that far across. */
  gone?: number;
  /** Drops the link home, so a stray click cannot end a recording. */
  locked?: boolean;
  actions?: React.ReactNode;
  /** Over the top bar. */
  above?: React.ReactNode;
  children: React.ReactNode;
}) {
  const logo = (
    <>
      <Logo />
      Retake
    </>
  );
  return (
    <div className={css.page} data-time={time}>
      <div className={css.sky} data-gone={gone !== undefined || undefined} style={{ "--gone-by": gone } as React.CSSProperties} aria-hidden="true">
        <b />
        <i />
      </div>
      {above}
      <header className={css.top}>
        {locked ? (
          <span className={css.logo}>{logo}</span>
        ) : (
          <Link href="/" className={css.logo}>
            {logo}
          </Link>
        )}
        <div className={css.actions}>{actions}</div>
      </header>
      {children}
    </div>
  );
}

/** Someone's photo, or the first letter of their name. */
export const Face = ({ name, photo }: { name: string; photo?: string | null }) => (
  <span className={css.face} aria-hidden="true">
    <Portrait name={name} photo={photo} />
  </span>
);

/** What is in that circle. */
export const Portrait = ({ name, photo, agent }: { name: string; photo?: string | null; agent?: string | null }) =>
  // eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
  photo ? <img src={photo} alt="" /> : agent ? "AI" : initial(name);
