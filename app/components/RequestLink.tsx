"use client";

import type { ReactNode } from "react";

const origins = ["project", "gallery", "world", "counter", "dealer", "budget", "delivery", "power", "station", "guide_restaurant", "guide_grinder", "guide_lineup", "guide_two", "guide_equipment", "guide_finance", "selection", "family", "comparison"] as const;
type Draft = { origin?: typeof origins[number]; task: string; city?: string; format?: string; model?: string };

export function readRequest(): Draft | null {
  const id = new URLSearchParams(location.search).get("draft");
  if (!id || !/^[a-f0-9-]{36}$/.test(id)) return null;
  try {
    const draft = JSON.parse(sessionStorage.getItem("sanremo-request") || "null");
    return draft?.id === id && typeof draft.task === "string" ? draft : null;
  } catch { return null; }
}

// Never send free text, draft ids or form fields to analytics.
export function requestOrigin() {
  const origin = readRequest()?.origin;
  return origin && origins.includes(origin) ? origin : undefined;
}

export function RequestLink({ children, className, ...draft }: Draft & { children: ReactNode; className?: string }) {
  // Keep the calculation in this tab only. The ordinary link works without storage.
  return <a className={className} href="/contacts/#request" onClick={event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    try {
      const id = crypto.randomUUID();
      sessionStorage.setItem("sanremo-request", JSON.stringify({ ...draft, id }));
      event.preventDefault();
      location.assign("/contacts/?draft=" + id + "#request");
    } catch { /* use the empty form */ }
  }}>{children}</a>;
}
