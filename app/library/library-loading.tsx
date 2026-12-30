"use client";

import { useSearchParams } from "next/navigation";
import { filterOf } from "@/lib/library-rules";
import { GhostGrid } from "./bug-grid";
import { Frame } from "./frame";

/** The library before its bugs are there. Nothing in it can be pressed yet. */
export function LibraryLoading({ email }: { email?: string }) {
  const address = useSearchParams();
  return (
    <>
      <p role="status" className="sr-only">
        Loading your bugs…
      </p>
      <div inert>
        <Frame
          filter={filterOf(address.get("show"))}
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
