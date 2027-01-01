import { COLOR, Logo, size } from "./frame";

const LABEL = { position: "absolute", display: "flex", borderRadius: 48, background: `${COLOR.background}d9` } as const;

/** One video, as big as the picture is. The chat writes its title below. The edit page shows the same: link-card.tsx. */
export function VideoPreview({ title, sender, still }: { title: string; sender: string | null; still: string | null }) {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, display: "flex", ...size }}>
      {still ? (
        // eslint-disable-next-line @next/next/no-img-element -- there is no browser here
        <img src={still} {...size} style={{ objectFit: "cover", objectPosition: "bottom" }} alt="" />
      ) : (
        <div style={{ display: "block", padding: "150px 64px 0", lineClamp: 2, fontSize: 64, lineHeight: 1.15, wordBreak: "break-word" }}>
          {title}
        </div>
      )}
      <svg viewBox="0 0 140 140" width={140} height={140} style={{ position: "absolute", left: 530, top: 245 }}>
        <circle cx="70" cy="70" r="70" fill="#fff" />
        <path d="M56 45v50l42-25z" fill={COLOR.background} stroke={COLOR.background} strokeWidth="6" strokeLinejoin="round" />
      </svg>
      {sender && (
        <div style={{ ...LABEL, top: 32, left: 32, padding: "12px 32px 14px", fontSize: 40, maxWidth: 820 }}>
          <div style={{ display: "block", lineClamp: 1, wordBreak: "break-all" }}>{`From ${sender}`}</div>
        </div>
      )}
      <div style={{ ...LABEL, right: 32, bottom: 32, padding: "10px 30px 10px 22px" }}>
        <Logo height={50} />
      </div>
    </div>
  );
}
