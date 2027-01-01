import Link from "next/link";
import { Logo } from "@/app/marks";
import css from "./shell.module.css";

/** A page of someone who is signed in, under their own sky (sky.tsx): a slim bar that stays at the top, and the page. */
export const Shell = ({
  place,
  account,
  children,
}: {
  /** Next to the logo: where they are. */
  place?: React.ReactNode;
  /** At the end: who they are. */
  account: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div data-shell className={css.shell}>
    <Bar place={place}>{account}</Bar>
    {children}
  </div>
);

/** The glass bar at the top of every page of the app. */
export function Bar({
  locked = false,
  place,
  children,
}: {
  /** Drops the link home, so a stray click cannot end a recording. */
  locked?: boolean;
  /** Next to the logo: where they are. */
  place?: React.ReactNode;
  /** At the end: what they can do. */
  children?: React.ReactNode;
}) {
  const logo = (
    <>
      <Logo />
      Retake
    </>
  );
  return (
    <header className={css.bar}>
      {locked ? (
        <span className={css.logo}>{logo}</span>
      ) : (
        <Link href="/" className={css.logo}>
          {logo}
        </Link>
      )}
      {place}
      <div className={css.end}>{children}</div>
    </header>
  );
}

/** A white sheet on the clouds. */
export const Panel = ({ className = "", ...rest }: React.ComponentProps<"section">) => (
  <section {...rest} className={`${css.panel} ${className}`} />
);
