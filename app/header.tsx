import Link from "next/link";
import { Logo } from "./marks";

/** `locked` drops the link home, so a stray click cannot end a recording. */
export function Header({ locked = false }: { locked?: boolean }) {
  const name = (
    <>
      <Logo />
      Retake
    </>
  );
  const look = "flex w-fit items-center gap-2.5 text-xl font-bold tracking-tight";
  return (
    <header className="py-6">
      {locked ? (
        <span className={look}>{name}</span>
      ) : (
        <Link href="/" className={look}>
          {name}
        </Link>
      )}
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
    <div role="alert" className="rounded-2xl border border-line bg-panel p-6 sm:p-10">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-prose text-muted">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
