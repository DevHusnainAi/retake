import Link from "next/link";
import { Logo } from "../../marks";
import { ReportView } from "./report-view";

export default async function ReportPage({ params }: PageProps<"/report/[id]">) {
  const { id } = await params;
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
