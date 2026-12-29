import { Logo } from "./marks";
import { ReportList } from "./report-list";

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <header className="flex items-center gap-2.5 py-6 text-xl font-bold tracking-tight">
        <Logo />
        Retake
      </header>
      <main className="pt-6 sm:pt-12">
        <ReportList />
      </main>
    </div>
  );
}
