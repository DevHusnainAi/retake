"use client";

import { useSearchParams } from "next/navigation";
import { useDrafts } from "@/app/drafts";
import { viewOf } from "@/lib/library-rules";
import { GhostGrid } from "./bug-grid";
import { Frame } from "./frame";

/** The library before its bugs are there. Nothing in it can be pressed yet. */
export function LibraryLoading({ email }: { email?: string }) {
  const address = useSearchParams();
  const { drafts = [] } = useDrafts();
  return (
    <>
      <p role="status" className="sr-only">
        Loading your bugs…
      </p>
      <div inert>
        <Frame
          view={viewOf(address.get("show"))}
          drafts={drafts.length}
          workspace={null}
          workspaceId={address.get("in")}
          email={email}
          search=""
          onSearch={() => {}}
        >
          <GhostGrid />
        </Frame>
      </div>
    </>
  );
}
