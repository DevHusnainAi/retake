"use client";

import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { useCopy } from "@/lib/use-copy";

const LOOK = {
  quiet: light.quiet,
  /** The one thing to do. */
  solid: light.solid,
  /** Over the picture in the library. As wide with "Copied" in it. */
  card: "btn btn-secondary btn-big min-w-27",
};

/** Copies the share link with this token. Only for a link that is on. */
export function CopyLink({
  token,
  look,
  copied: already = false,
}: {
  token: string;
  look: keyof typeof LOOK;
  /** It was copied for them just now. */
  copied?: boolean;
}) {
  const { state, copy } = useCopy();
  const path = `/r/${token}`;

  // The browser can refuse to copy. Then the link itself is there to copy by hand.
  if (state === "failed") {
    return (
      <input
        readOnly
        aria-label="Link to share"
        value={location.origin + path}
        ref={(input) => input?.select()}
        className="field w-40 text-ink md:w-64"
      />
    );
  }
  const copied = already || state === "copied";
  return (
    <button type="button" className={LOOK[look]} onClick={() => copy(location.origin + path)}>
      {look !== "card" && <Icon name={copied ? "check" : "link"} className="size-4" />}
      <span aria-live="polite">{!copied ? "Copy link" : look === "card" ? "Copied" : "Link copied"}</span>
    </button>
  );
}
