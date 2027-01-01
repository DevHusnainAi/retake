import { COLOR, Logo } from "./frame";

/** Says what Retake is, and nothing about any report. */
export function NeutralPreview() {
  return (
    <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", gap: 44 }}>
      <Logo height={112} />
      <div style={{ fontSize: 52, lineHeight: 1.25, color: COLOR.muted }}>
        Say it once.
      </div>
    </div>
  );
}
