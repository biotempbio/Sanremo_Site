"use client";

import type { ReactNode } from "react";

type Draft = { task: string; format?: string; model?: string };

export function readRequest(): Draft | null {
  const id = new URLSearchParams(location.search).get("draft");
  if (!id || !/^[a-f0-9-]{36}$/.test(id)) return null;
  try {
    const draft = JSON.parse(sessionStorage.getItem("sanremo-request") || "null");
    return draft?.id === id && typeof draft.task === "string" ? draft : null;
  } catch { return null; }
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
