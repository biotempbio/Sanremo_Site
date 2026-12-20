"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { crossLinkParams } from "@/lib/bomber-cross-links.mjs";
declare global { interface Window { ym?: (...args: unknown[]) => void } }
export function AnalyticsEvents() {
  const pathname = usePathname();
  useEffect(() => {
    const id = Number(process.env.NEXT_PUBLIC_METRIKA_ID); if (location.hostname !== "sanremomachines.ru" || !id) return;
    const goal = (name: string) => window.ym?.(id, "reachGoal", name);
    const crossClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link) return;
      const params = crossLinkParams({ hostname: location.hostname, type: event.type, button: event.button, marker: link.dataset.crossLink, href: link.href, placement: link.dataset.crossLinkPlacement, page: pathname || "/" });
      if (params) window.ym?.(id, "reachGoal", "cross_link_click", params);
    };
    const click = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest("a");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      const label = link.textContent?.trim().toLocaleLowerCase("ru-RU") ?? "";
      if (href.startsWith("tel:")) goal("phone_click");
      if (href.startsWith("mailto:")) goal("email_click");
      if (link.hasAttribute("download") || /\.(?:pdf|docx?|xlsx?)(?:[?#]|$)/i.test(href)) goal("document_download");
      const dealerPage = href === "/dealers/" || (href.startsWith("/dealers/?sku=") && link.dataset.analyticsAction === "dealer-buy");
      const dealerLink = dealerPage || link.matches("[data-dealer-link]") || (pathname === "/dealers/" && /^https?:\/\//.test(href));
      if (dealerLink) goal("dealer_click");
      // Keep the historical goal, split only verified dealer links in visit parameters.
      const step = link.hasAttribute("data-dealer-link") ? "external" : href.startsWith("/dealers/") ? "directory" : null;
      if (step) window.ym?.(id, "params", { dealer_path: { [step]: 1 } });
      if (dealerPage && (link.dataset.analyticsAction === "dealer-buy" || (pathname?.startsWith("/products/") && label === "где купить"))) goal("dealer_buy_click");
      if (dealerPage && (link.dataset.analyticsAction === "dealer-find" || label === "найти дилера")) goal("dealer_find_click");
    };
    document.addEventListener("click", click);
    document.addEventListener("click", crossClick);
    document.addEventListener("auxclick", crossClick);
    let quizSent = false;
    const observer = pathname === "/choose/" ? new MutationObserver(() => {
      if (!quizSent && document.querySelector(".chooser-result [data-quiz-result]")) { quizSent = true; goal("quiz_done"); }
    }) : null;
    observer?.observe(document.body, { childList: true, subtree: true });
    return () => { document.removeEventListener("click", click); document.removeEventListener("click", crossClick); document.removeEventListener("auxclick", crossClick); observer?.disconnect(); };
  }, [pathname]);
  return null;
}
