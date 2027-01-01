import Link from "next/link";
import { Logo } from "@/app/marks";
import css from "./bar.module.css";

/** The top of the home page. */
export const Bar = ({ links }: { links: string[][] }) => (
  <header className={css.bar}>
    <a href="#top" className={css.logo}>
      <Logo />
      Retake
    </a>
    <nav aria-label="This page">
      {links.map(([label, to]) => (
        <a key={to} href={to}>
          {label}
        </a>
      ))}
    </nav>
    <Link href="/sign-in">Sign in</Link>
    <Link href="/record" className={css.white}>
      Record
    </Link>
  </header>
);
