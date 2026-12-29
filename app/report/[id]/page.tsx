import { Anybody, Onest } from "next/font/google";
import Link from "next/link";
import { Logo } from "../../marks";
import { ReportView } from "./report-view";

// Exploration only: ?look=a and ?look=b show the two visual directions.
const anybody = Anybody({ subsets: ["latin"], axes: ["wdth"] });
const onest = Onest({ subsets: ["latin"] });

export default async function ReportPage({ params, searchParams }: PageProps<"/report/[id]">) {
  const { id } = await params;
  const { look } = await searchParams;
  if (look === "a" || look === "b") {
    return (
      <div className={`look-${look} min-h-svh ${(look === "a" ? anybody : onest).className}`}>
        <ReportView key={id} id={id} look={look} />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-7xl px-5 pb-16">
      <header className="flex py-6">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
          <Logo />
          Retake
        </Link>
      </header>
      <main>
        <ReportView key={id} id={id} />
      </main>
    </div>
  );
}
