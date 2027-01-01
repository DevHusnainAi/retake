"use client";

import { usePathname } from "next/navigation";
import { Frame } from "@/app/account-pages/frame";
import type { Hour } from "@/app/light/rise";

const HOURS: Record<string, Hour> = { "/sign-up": "noon", "/forgot-password": "night", "/new-password": "night" };

/** One sky over all of these pages, which goes on to the hour of the next one. */
export default function AccountLayout({ children }: LayoutProps<"/">) {
  return <Frame hour={HOURS[usePathname()]}>{children}</Frame>;
}
