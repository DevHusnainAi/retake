import Link from "next/link";
import { Logo } from "./marks";

/** The top of every page. A report also puts its name, a line about it, and its status here. */
export function Header({
  locked = false,
  title,
  note,
  children,
}: {
  /** Drops the link home, so a stray click cannot end a recording. */
  locked?: boolean;
  title?: string;
  note?: React.ReactNode;
  /** On the right. */
  children?: React.ReactNode;
}) {
  const name = (
    <>
      <Logo />
      Retake
    </>
  );
  const look = "wide flex min-h-11 items-center gap-2.5 text-lg";
  return (
    <header className="flex min-h-14 flex-wrap items-center gap-x-3 px-4 py-1 md:min-h-16 md:gap-x-8 md:px-5 lg:flex-nowrap">
      {locked ? (
        <span className={look}>{name}</span>
      ) : (
        <Link href="/" className={look}>
          {name}
        </Link>
      )}
      {title && (
        <div className="order-last w-full min-w-0 pb-1 lg:order-none lg:w-auto lg:flex-1 lg:pb-0">
          <h1 className="text-lg leading-6 font-bold text-pretty wrap-anywhere">{title}</h1>
          {note && <div className="mt-0.5 text-sm text-muted">{note}</div>}
        </div>
      )}
      {children && <div className="ml-auto flex shrink-0 items-center gap-3 max-md:text-[0.9375rem] md:gap-5">{children}</div>}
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
