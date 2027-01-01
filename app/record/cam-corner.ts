import { CAM } from "@/lib/steps";

/** Where the camera is in a video of this shape. lib/convert.ts draws it at the same place. */
export const camCorner = (ratio = 16 / 9): React.CSSProperties => ({
  height: `${CAM.size * 100}%`,
  aspectRatio: 1,
  bottom: `${CAM.margin * 100}%`,
  left: `${(CAM.margin * 100) / ratio}%`,
});
