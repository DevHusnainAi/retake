import { ViewTransition } from "react";

/** The picture of a video, which grows from its card in the library into the player. Where a browser cannot do that, the page simply opens. */
export const Grows = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <ViewTransition name={`video-${id}`} share="grow" default="none">
    {children}
  </ViewTransition>
);
