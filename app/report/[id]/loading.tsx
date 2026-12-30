"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/app/header";
import { openedAt } from "@/lib/opened";
import { ReportPage } from "./report-page";
import { Stage, StageSide } from "./stage";

/** A report before it is there: the title and the pictures of the card that was pressed, or plain shapes. */
export default function Loading() {
  const path = usePathname();
  // This file also covers the recorder of a retake.
  if (path.endsWith("/retake")) return <Header />;

  const bug = openedAt(path);
  const videos = bug && !bug.after ? <OneVideo still={bug.before} /> : <TwoVideos before={bug?.before} after={bug?.after?.still} />;
  return (
    <div inert aria-busy="true">
      {bug ? (
        <ReportPage title={bug.title} status={bug.status}>
          {videos}
        </ReportPage>
      ) : (
        <>
          <Header beside={<div className="h-5 w-48 rounded bg-soft" />} />
          <main className="col pb-8">{videos}</main>
        </>
      )}
    </div>
  );
}

function Still({ address }: { address?: string | null }) {
  if (!address) return <div className="still bg-soft" />;
  // eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
  return <img src={address} alt="" className="still bg-soft" />;
}

/** The bar below a video. */
const Bar = () => (
  <div className="bar">
    <div className="h-tap" />
  </div>
);

const TwoVideos = ({ before, after }: { before?: string | null; after?: string | null }) => (
  <div className="player">
    <Stage>
      <StageSide side="before">
        <Still address={before} />
      </StageSide>
      <StageSide side="after">
        <Still address={after} />
      </StageSide>
    </Stage>
    <Bar />
    <div className="two-cards">
      <div className="panel h-64" />
      <div className="panel h-64" />
    </div>
  </div>
);

/** In the same place as bug-video.tsx. e2e/loading.mjs compares both. */
const OneVideo = ({ still }: { still: string | null }) => (
  <div className="one-video">
    <div>
      <div className="frame aspect-video">
        {still && (
          // eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
          <img src={still} alt="" className="size-full object-contain" />
        )}
      </div>
      <Bar />
    </div>
    <div className="panel h-64" />
  </div>
);
