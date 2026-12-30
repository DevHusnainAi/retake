import { answerVersion, getSharedStory } from "@/lib/story";

export async function GET(_: Request, { params }: RouteContext<"/r/[token]/version">) {
  return answerVersion(await getSharedStory((await params).token));
}
