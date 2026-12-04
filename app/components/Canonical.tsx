"use client";
import { usePathname } from "next/navigation";
import { SEO_UPGRADE_CANONICAL_PATHS } from "@/lib/seo-upgrade-paths";
export function Canonical({ siteUrl }: { siteUrl: string }) {
  const pathname = usePathname();
  const path = pathname === "/" ? "/" : `${pathname.replace(/\/$/, "")}/`;
  if (SEO_UPGRADE_CANONICAL_PATHS.includes(path)) return null;
  return <link rel="canonical" href={new URL(path, siteUrl).toString()} />;
}
