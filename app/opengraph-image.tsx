import { drawPreview } from "./preview/frame";
import { NeutralPreview } from "./preview/neutral";

// For the home page, and for every page that has no preview of its own.
export { size } from "./preview/frame";
export const contentType = "image/png";
export const alt = "Retake";

export default function Image() {
  return drawPreview(<NeutralPreview />);
}
