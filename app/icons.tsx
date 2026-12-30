import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowCounterClockwise";
import { ArrowsInSimpleIcon } from "@phosphor-icons/react/dist/ssr/ArrowsInSimple";
import { ArrowsOutSimpleIcon } from "@phosphor-icons/react/dist/ssr/ArrowsOutSimple";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { ClockIcon } from "@phosphor-icons/react/dist/ssr/Clock";
import { CornersInIcon } from "@phosphor-icons/react/dist/ssr/CornersIn";
import { CornersOutIcon } from "@phosphor-icons/react/dist/ssr/CornersOut";
import { DotsThreeIcon } from "@phosphor-icons/react/dist/ssr/DotsThree";
import { FilmStripIcon } from "@phosphor-icons/react/dist/ssr/FilmStrip";
import { LinkIcon } from "@phosphor-icons/react/dist/ssr/Link";
import { LinkBreakIcon } from "@phosphor-icons/react/dist/ssr/LinkBreak";
import { PauseIcon } from "@phosphor-icons/react/dist/ssr/Pause";
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus";
import { RecordIcon } from "@phosphor-icons/react/dist/ssr/Record";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { SpeakerSlashIcon } from "@phosphor-icons/react/dist/ssr/SpeakerSlash";
import { SquaresFourIcon } from "@phosphor-icons/react/dist/ssr/SquaresFour";
import { TrashIcon } from "@phosphor-icons/react/dist/ssr/Trash";
import { UserIcon } from "@phosphor-icons/react/dist/ssr/User";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";

// Every icon of the app, by what it means here. All are from Phosphor.

const ICONS = {
  add: PlusIcon,
  again: ArrowCounterClockwiseIcon,
  all: SquaresFourIcon,
  check: CheckIcon,
  delete: TrashIcon,
  drafts: FilmStripIcon,
  fixed: CheckCircleIcon,
  fullScreen: CornersOutIcon,
  large: ArrowsOutSimpleIcon,
  leaveFullScreen: CornersInIcon,
  link: LinkIcon,
  linkOff: LinkBreakIcon,
  more: DotsThreeIcon,
  needsYou: WarningCircleIcon,
  pause: PauseIcon,
  person: UserIcon,
  play: PlayIcon,
  recorded: RecordIcon,
  small: ArrowsInSimpleIcon,
  sound: SpeakerHighIcon,
  soundOff: SpeakerSlashIcon,
  waiting: ClockIcon,
};

export type IconName = keyof typeof ICONS;

const WEIGHT: Partial<Record<IconName, "fill" | "bold">> = { play: "fill", pause: "fill", more: "bold", recorded: "fill" };

/** Only a picture: the button around it has the name. */
export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const Picture = ICONS[name];
  return <Picture aria-hidden="true" weight={WEIGHT[name]} className={`shrink-0 ${className}`} />;
}
