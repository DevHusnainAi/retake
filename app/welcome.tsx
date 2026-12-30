import Link from "next/link";
import { preload } from "react-dom";
import { picture } from "@/lib/example";
import { SIDES } from "@/lib/sync";
import { Header } from "./header";
import { ExampleStage, type Example } from "./home/example-stage";
import styles from "./home/home.module.css";
import { Sections } from "./home/sections";
import { Unfinished } from "./home/unfinished";
import { RecordLink } from "./record-link";

/** The home page of someone without bugs: what Retake does, and a real bug and its retake playing. */
export function Welcome({ example }: { example: Example | null }) {
  if (example) for (const side of SIDES) preload(picture(side), { as: "image", fetchPriority: "high" });
  return (
    <div className={styles.page}>
      <Header>
        <Link href="/sign-in" className="link text-muted">
          Sign in
        </Link>
      </Header>
      {/* On a phone the videos are as wide as the headline and the button. */}
      <main className="col pb-8 [--around:0rem]">
        <Unfinished />
        <div className={styles.top}>
          <h1 className={`wide ${styles.headline}`}>
            <span className={styles.show}>Show the bug.</span>{" "}
            <span className={styles.prove}>Prove it’s fixed.</span>
          </h1>
        </div>
        <div className="mt-3 mb-1 flex items-center justify-between gap-6 max-md:[&>a]:w-full md:my-3">
          <p className="text-lg text-pretty text-muted max-md:hidden">
            Record a bug, then the same steps after the fix. Both play side by side.
          </p>
          <RecordLink />
        </div>
        <div className={styles.stage}>
          <ExampleStage example={example} />
        </div>
        <Sections />
      </main>
    </div>
  );
}
