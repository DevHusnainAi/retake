import { Header } from "./header";
import { ReportList } from "./report-list";

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <Header />
      <main className="pt-6 sm:pt-12">
        <ReportList />
      </main>
    </div>
  );
}
