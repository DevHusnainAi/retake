import Link from "next/link";
import { Logo } from "@/app/marks";
import { initial } from "@/app/r/[token]/people";
import css from "./light.module.css";
import { Rise, RiseNear, type Hour } from "./rise";

/** A page with its top bar under the sky of whoever is here: see sky.tsx. */
export function LightPage({
  rises,
  gone,
  locked = false,
  actions,
  above,
  children,
}: {
  /** For a page with a form: its own hour, and the sun or the moon comes up while it is filled in. */
  rises?: Hour;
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
    <div className={css.page} data-rises={rises} data-light={rises ? undefined : ""}>
      {rises && <Rise />}
      {gone !== undefined && <b className={css.timer} style={{ "--gone-by": gone } as React.CSSProperties} aria-hidden="true" />}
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
      {rises && <RiseNear />}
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
