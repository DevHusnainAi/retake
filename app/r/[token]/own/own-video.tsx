import { LiveUpdates } from "@/app/live-updates";
import { accountName } from "@/lib/account-name";
import type { FullReport } from "@/lib/reports";
import { getStory, versionOf } from "@/lib/story";
import type { User } from "@/lib/supabase/server";
import { watchCounts } from "@/lib/watches";
import { membershipOf } from "@/lib/workspaces";
import { OwnView } from "./own-view";

/** The page of a video for someone who may see it without its link. Null when it went away in the meantime. */
export async function OwnVideo({ user, found }: { user: User; /** From getReport, which checked that. */ found: FullReport }) {
  const { id } = found.report;
  const [story, membership, name, counts] = await Promise.all([getStory(id), membershipOf(user), accountName(user), watchCounts()]);
  if (!story) return null;
  return (
    <OwnView
      key={id}
      {...found}
      story={story}
      name={membership?.name ?? name}
      watched={counts.get(id)}
      above={
        <LiveUpdates path={`/report/${id}`} gone="This video was deleted, or you can’t open it any more." {...versionOf(story)} />
      }
    />
  );
}
