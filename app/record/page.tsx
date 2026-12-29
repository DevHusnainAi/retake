import type { Metadata } from "next";
import { Recorder } from "./recorder";

export const metadata: Metadata = { title: "Record a bug · Retake" };

export default function RecordPage() {
  return <Recorder />;
}
