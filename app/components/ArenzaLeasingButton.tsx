"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { makeLeasingOrder, type LeasingOrderItem } from "@/lib/arenza-core.mjs";
import { arenzaGoal, openArenzaWidget } from "@/lib/arenza-widget";

export function ArenzaLeasingButton({ href, items, children, className, source = "product", disabled = false }: {
  href: string; items: readonly LeasingOrderItem[]; children: ReactNode;
  className?: string; source?: "product" | "cart"; disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const latest = useRef({ href, items });
  const mounted = useRef(true);
  useEffect(() => { latest.current = { href, items }; }, [href, items]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function activate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (busy || disabled) return;
    const action = openArenzaWidget(() => {
      if (!mounted.current) throw new Error("activation_cancelled");
      return makeLeasingOrder(latest.current.items);
    });
    if (!action) return;
    arenzaGoal(source === "cart" ? "arenza_cart_leasing_click" : "arenza_leasing_click", { sku: items[0]?.id ?? "", count: items.length });
    setBusy(true);
    try { await action; }
    catch (error) {
      if (!mounted.current) return;
      arenzaGoal("arenza_widget_error", { source, reason: error instanceof Error ? error.message : "widget_error" });
      window.location.assign(latest.current.href);
    } finally { if (mounted.current) setBusy(false); }
  }
  return <a href={href} className={[className, "arenza-leasing-trigger"].filter(Boolean).join(" ")} onClick={activate} aria-busy={busy || undefined} aria-disabled={busy || disabled || undefined}>{busy ? "Загрузка…" : children}</a>;
}
