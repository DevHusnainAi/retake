import Link from "next/link";
import { Panel } from "@/app/light/shell";
import { Place } from "@/app/settings/place";
import type { Workspace } from "@/lib/workspaces";
import { Invite } from "./invite";
import { Leave } from "./leave";
import { Members } from "./members";
import styles from "./workspace.module.css";

/** `videos` is missing while the page is on its way. */
export function WorkspaceView({
  user,
  workspace: { id, name, members, isOwner, inviteToken },
  photos = {},
  videos,
}: {
  user: { id: string; email: string };
  workspace: Workspace;
  /** Of the members, by their id. */
  photos?: Record<string, string>;
  videos?: number;
}) {
  return (
    <Place
      title={name}
      says={
        <>
          <p>{members.length === 1 ? "Only you so far." : `${members.length} people.`}</p>
          <Link href={`/?in=${id}`} className={styles.videos} data-main={!isOwner || undefined}>
            See the videos
          </Link>
        </>
      }
      account={{ user, name: members.find((member) => member.id === user.id)?.name, photo: photos[user.id] }}
    >
      {isOwner && (
        <Panel aria-label="Invite people" className={styles.invite}>
          <div>
            <h2>{members.length === 1 ? "Invite your first person." : "Invite people."}</h2>
            <p>Anyone with this link can join and see every video in this workspace.</p>
          </div>
          <Invite token={inviteToken} />
        </Panel>
      )}
      <Panel aria-label="Members" className={styles.people}>
        <Members members={members} photos={photos} you={user.id} canRemove={isOwner} />
        <p className={styles.rules}>
          Everyone here can watch its videos, comment and record them again. Only the person who made a video can delete it or
          turn its link off.
        </p>
      </Panel>
      {videos !== undefined && <Leave name={name} isOwner={isOwner} videos={videos} />}
    </Place>
  );
}
