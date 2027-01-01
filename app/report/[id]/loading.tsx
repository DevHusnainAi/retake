"use client";

import { usePathname } from "next/navigation";
import { Compare } from "@/app/light/compare";
import { LightPage } from "@/app/light/frame";
import { Grows } from "@/app/light/grows";
import { Watch } from "@/app/r/[token]/watch";
import css from "@/app/r/[token]/watch.module.css";
import type { Bug } from "@/lib/library-rules";
import { openedAt } from "@/lib/opened";
import { showsStatus } from "@/lib/report-rules";

/** Your video before it is there: the title and the pictures of the card that was pressed, or plain shapes. */
export default function Loading() {
  const path = usePathname();
  // This file also covers the recorder of a retake.
  if (path.endsWith("/retake")) return <LightPage>{null}</LightPage>;

  const bug = openedAt(path);
  return (
    <div inert aria-busy="true">
      <Watch
        title={bug?.title ?? ""}
        status={bug && showsStatus(bug.status, bug.steps.length, bug.after !== null) ? bug.status : undefined}
        createdAt={bug?.createdAt}
      >
        <section className={css.player}>
          {bug ? (
            <Grows id={bug.id}>
              <Picture bug={bug} />
            </Grows>
          ) : (
            <Picture bug={null} />
          )}
          {/* The height of the play bar, and of the steps. */}
          <div className={css.controls}>
            <div className={css.barGhost} />
          </div>
          {bug && bug.steps.length > 0 && (
            <div className={css.steps} data-steps>
              <div className={css.stepsGhost} />
            </div>
          )}
        </section>
        <section className={css.ask} />
        <section className={css.panel} />
      </Watch>
    </div>
  );
}

function Picture({ bug }: { bug: Bug | null }) {
  if (!bug?.after) return <div className={css.frame}>{bug && <Still address={bug.before} />}</div>;
  return (
    <Compare
      className={css.frame}
      step={2}
      before={<Still address={bug.before} />}
      after={<Still address={bug.after.still} />}
    />
  );
}

// eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
const Still = ({ address }: { address: string | null }) => address && <img src={address} alt="" />;
