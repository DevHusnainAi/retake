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
    <header className={css.bar}>
      <Link href="/" className={css.logo}>
        <Logo />
        Retake
      </Link>
      {place}
      <div className={css.end}>{account}</div>
    </header>
    {children}
  </div>
);

/** A white sheet on the clouds. */
export const Panel = ({ className = "", ...rest }: React.ComponentProps<"section">) => (
  <section {...rest} className={`${css.panel} ${className}`} />
);
