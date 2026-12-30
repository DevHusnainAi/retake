import Link from "next/link";
import { Logo } from "./marks";

const LOGO = "flex min-h-tap shrink-0 items-center gap-2 rounded-xl";

/** The logo and the name, which go home. */
export function HomeLink({ children = "Retake" }: { children?: React.ReactNode }) {
  return (
    <Link href="/" className={LOGO}>
      <Logo />
      <span className="wide text-lg">{children}</span>
    </Link>
  );
}

/** The top of every page but the library. */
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
  const name = <span className={beside ? "max-md:sr-only" : ""}>Retake</span>;
  return (
    <header>
      <div className={`col flex min-h-12 items-center gap-3 md:min-h-14 md:gap-4 ${beside ? "max-md:py-2" : ""}`}>
        {locked ? (
          <span className={LOGO}>
            <Logo />
            <span className="wide text-lg">{name}</span>
          </span>
        ) : (
          <HomeLink>{name}</HomeLink>
        )}
        {beside && (
          <div className="flex min-w-0 flex-1 items-center gap-3 md:border-l md:border-line md:pl-4">{beside}</div>
        )}
        {children && <div className="ml-auto flex shrink-0 items-center max-md:-mr-1.5 md:gap-2">{children}</div>}
      </div>
    </header>
  );
}

/** One message, and at most one thing to do about it. For a page with "middle". */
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
    <div role="alert" className="max-w-md text-center">
      <h1 className="title">{title}</h1>
      <p className="mt-2 text-pretty text-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
