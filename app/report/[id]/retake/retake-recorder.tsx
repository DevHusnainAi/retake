"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Header, Message } from "@/app/header";
import { Recorder, type Original } from "@/app/record/recorder";
import { getReport, listRecordings } from "@/lib/local";

export function RetakeRecorder({ reportId }: { reportId: string }) {
  const [original, setOriginal] = useState<Original | "loading" | "missing">("loading");

  useEffect(() => {
    Promise.all([getReport(reportId), listRecordings(reportId)]).then(
      ([report, recordings]) => {
        const bug = recordings.find((r) => r.kind === "bug");
        setOriginal(report && bug ? { reportId, title: report.title, steps: bug.steps } : "missing");
      },
      (error) => {
        console.error(error);
        setOriginal("missing");
      },
    );
  }, [reportId]);

  if (typeof original === "object") return <Recorder original={original} />;
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <Header />
      <main className="pt-6">
        {original === "loading" ? (
          <p role="status" className="text-muted">
            Loading the steps…
          </p>
        ) : (
          <Message
            title="This report is not here"
            action={
              <Link href="/" className="btn btn-primary">
                See your reports
              </Link>
            }
          >
            Reports stay in the browser they were recorded in. Open this link there to record a
            retake.
          </Message>
        )}
      </main>
    </div>
  );
}
