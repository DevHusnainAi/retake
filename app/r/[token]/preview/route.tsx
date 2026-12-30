import { drawPreview } from "@/app/preview/frame";
import { NeutralPreview } from "@/app/preview/neutral";
import { ReportPreview } from "@/app/preview/report";
import { getPreview } from "@/lib/preview";

// Never kept anywhere, so that turning the link off also takes its picture away.
const HEADERS = { "cache-control": "private, no-store", "x-robots-tag": "noindex" };

/** The picture that Slack and others show under a share link. A link that is off looks like an unknown one. */
export async function GET(_: Request, { params }: RouteContext<"/r/[token]/preview">) {
  const preview = await getPreview((await params).token);
  if (!preview) return drawPreview(<NeutralPreview />, HEADERS);
  try {
    return await drawPreview(<ReportPreview {...preview} />, HEADERS);
  } catch (error) {
    console.error(error); // a picture that is not really one
    return drawPreview(<ReportPreview {...preview} before={null} after={preview.after === undefined ? undefined : null} />, HEADERS);
  }
}
