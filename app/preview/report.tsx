import { STATUS_WORDS } from "@/lib/report-rules";
import type { Preview } from "@/lib/preview";
import { COLOR, Logo } from "./frame";
import { VideoPreview } from "./video";

const BORDER = 3;
/** 16:9 inside the border, like most screens. */
const SHOT = { width: 542, height: 305 };

const PILL = { open: COLOR.open, fix_in: COLOR.claimed, still_broken: COLOR.broken, fixed: COLOR.accent };

export function ReportPreview({ title, status, sender, before, after }: Preview) {
  if (after === undefined) return <VideoPreview title={title} sender={sender} still={before} />;
  const pill = PILL[status];
  return (
    <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Logo height={44} />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "4px 24px 6px",
            borderRadius: 32,
            border: `2px solid ${pill}`,
            background: status === "fixed" ? pill : `${pill}24`,
            color: status === "fixed" ? COLOR.ink : pill,
            fontSize: 34,
          }}
        >
          <Dot color={status === "fixed" ? COLOR.ink : pill} />
          {STATUS_WORDS[status]}
        </div>
      </div>
      <div style={{ display: "block", paddingRight: 32, lineClamp: 2, fontSize: 48, lineHeight: 1.15, wordBreak: "break-word" }}>
        {title}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Side label="Before" color={COLOR.track} picture={before} />
        <Side label="After" dot color={COLOR.accent} picture={after} />
      </div>
    </div>
  );
}

const Dot = ({ color }: { color: string }) => (
  <div style={{ width: 18, height: 18, borderRadius: 9, background: color }} />
);

function Side({
  label,
  dot = false,
  color,
  picture,
}: {
  label: string;
  dot?: boolean;
  /** Of the border. */
  color: string;
  /** Null when it is missing: then the frame is empty. */
  picture: string | null;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 34, lineHeight: 1.2 }}>
        {dot && <Dot color={COLOR.accent} />}
        {label}
      </div>
      <div
        style={{
          width: SHOT.width + 2 * BORDER,
          height: SHOT.height + 2 * BORDER,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          border: `${BORDER}px solid ${color}`,
          borderRadius: 16,
          background: COLOR.soft,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- there is no browser here */}
        {picture && <img src={picture} {...SHOT} style={{ objectFit: "contain" }} alt="" />}
      </div>
    </div>
  );
}
