import { answerVersion, getStory } from "@/lib/story";

export async function GET(_: Request, { params }: RouteContext<"/report/[id]/version">) {
  return answerVersion(await getStory((await params).id));
}
