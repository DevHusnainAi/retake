import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowCounterClockwise";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { CaretUpDownIcon } from "@phosphor-icons/react/dist/ssr/CaretUpDown";
import { ChatIcon } from "@phosphor-icons/react/dist/ssr/Chat";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { CornersInIcon } from "@phosphor-icons/react/dist/ssr/CornersIn";
import { CornersOutIcon } from "@phosphor-icons/react/dist/ssr/CornersOut";
import { DotsThreeIcon } from "@phosphor-icons/react/dist/ssr/DotsThree";
import { EyeIcon } from "@phosphor-icons/react/dist/ssr/Eye";
import { EyeSlashIcon } from "@phosphor-icons/react/dist/ssr/EyeSlash";
import { FilmStripIcon } from "@phosphor-icons/react/dist/ssr/FilmStrip";
import { GearSixIcon } from "@phosphor-icons/react/dist/ssr/GearSix";
import { LinkIcon } from "@phosphor-icons/react/dist/ssr/Link";
import { LinkBreakIcon } from "@phosphor-icons/react/dist/ssr/LinkBreak";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import { PauseIcon } from "@phosphor-icons/react/dist/ssr/Pause";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/ssr/PencilSimple";
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { RecordIcon } from "@phosphor-icons/react/dist/ssr/Record";
import { SignOutIcon } from "@phosphor-icons/react/dist/ssr/SignOut";
import { SparkleIcon } from "@phosphor-icons/react/dist/ssr/Sparkle";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { SpeakerSlashIcon } from "@phosphor-icons/react/dist/ssr/SpeakerSlash";
import { TrashIcon } from "@phosphor-icons/react/dist/ssr/Trash";
import { UserIcon } from "@phosphor-icons/react/dist/ssr/User";
import { UsersThreeIcon } from "@phosphor-icons/react/dist/ssr/UsersThree";

// Every icon of the app, by what it means here. All are from Phosphor.

const ICONS = {
  again: ArrowCounterClockwiseIcon,
  ai: SparkleIcon,
  check: CheckIcon,
  choose: CaretUpDownIcon,
  delete: TrashIcon,
  fullScreen: CornersOutIcon,
  go: ArrowRightIcon,
  hide: EyeSlashIcon,
  leaveFullScreen: CornersInIcon,
  link: LinkIcon,
  linkOff: LinkBreakIcon,
  more: DotsThreeIcon,
  open: CaretDownIcon,
  pause: PauseIcon,
  comment: ChatIcon,
  people: UsersThreeIcon,
  person: UserIcon,
  play: PlayIcon,
  recorded: RecordIcon,
  rename: PencilSimpleIcon,
  search: MagnifyingGlassIcon,
  settings: GearSixIcon,
  show: EyeIcon,
  signOut: SignOutIcon,
  sound: SpeakerHighIcon,
  soundOff: SpeakerSlashIcon,
  videos: FilmStripIcon,
};

export type IconName = keyof typeof ICONS;

const WEIGHT: Partial<Record<IconName, "fill" | "bold">> = {
  choose: "bold",
  go: "bold",
  more: "bold",
  open: "bold",
  pause: "fill",
  play: "fill",
  recorded: "fill",
  search: "bold",
};

/** Only a picture: the button around it has the name. */
export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const Picture = ICONS[name];
  return <Picture aria-hidden="true" weight={WEIGHT[name]} className={`shrink-0 ${className}`} />;
}
