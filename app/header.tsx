import Link from "next/link";
import { Logo } from "./marks";

/** The top of every page. */
export function Header({
  locked = false,
  beside,
  children,
}: {
  /** Drops the link home, so a stray click cannot end a recording. */
  locked?: boolean;
  /** Next to the logo, which is then without its name on a phone. */
  beside?: React.ReactNode;
  /** On the right. */
  children?: React.ReactNode;
}) {
  const name = (
    <>
      <Logo />
      <span className={beside ? "max-md:sr-only" : ""}>Retake</span>
    </>
  );
  const look = "wide flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg text-lg";
  return (
    <header className="col flex min-h-11.5 items-center gap-3 md:min-h-16 md:gap-4">
      {locked ? (
        <span className={look}>{name}</span>
      ) : (
        <Link href="/" className={look}>
          {name}
        </Link>
      )}
      {beside && (
        <div className="flex min-w-0 flex-1 items-center gap-3 md:border-l md:border-line md:pl-4">{beside}</div>
      )}
      {children && <div className="ml-auto shrink-0">{children}</div>}
    </header>
  );
}

/** A page with one message, and at most one thing to do about it. */
export function Message({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div role="alert">
      <h1 className="title max-w-2xl">{title}</h1>
      <p className="mt-4 max-w-prose text-lg text-pretty text-muted">{children}</p>
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}
