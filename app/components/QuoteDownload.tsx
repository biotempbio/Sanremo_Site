"use client";
import { ShareProposal } from "./ShareProposal";
import { comparisonPath, proposalPath, proposalEvent, type LeaseTerms } from "@/lib/shared-quote";
import { useState } from "react";
import { resolveQuote, type QuoteItem, type QuoteSource } from "@/lib/quote";
import styles from "./QuoteDownload.module.css";

function track(source: QuoteSource, stage: "start" | "generated" | "error") {
  const id = Number(process.env.NEXT_PUBLIC_METRIKA_ID);
  if (!id || location.hostname !== "sanremomachines.ru") return;
  try { window.ym?.(id, "params", { quote_pdf: { [source]: { [stage]: 1 } } }); }
  catch { /* Metrics must not affect the download. */ }
}

export function QuoteDownload({ items, source, wishes, terms }: { terms?: LeaseTerms; wishes?: string; items: QuoteItem[]; source: QuoteSource }) {
  const compare = source === "compare";
  const basePath = compare ? comparisonPath(items.map(item=>item.code)) : proposalPath(items, terms);
  const path = source === "prices" || source === "chooser" ? basePath.replace("/cart/#", "/cart/?from=" + source + "#") : basePath;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function download() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    track(source, "start");
    try {
      const [response, { createQuote }] = await Promise.all([
        fetch("/shop/catalog.json", { cache: "no-store", signal: AbortSignal.timeout(15000) }),
        import("@/lib/quote-pdf"),
      ]);
      if (!response.ok) throw Error("catalog");
      const catalog = await response.json();
      const quote = resolveQuote(items, catalog);
      const file = await createQuote(quote, catalog, source, wishes, path);
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.download = (compare ? "Sanremo-Comparison-" : "Sanremo-KP-") + items[0].code + ".pdf";
      link.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      link.click();
      track(source, "generated");
      proposalEvent(source,"pdf");
    } catch { setFailed(true); track(source, "error"); }
    finally { setBusy(false); }
  }
  if (!items.length) return null;
  return <div className={styles.wrap}>
    <button data-quote-pdf="" type="button" className={styles.download} onClick={download} disabled={busy} aria-busy={busy}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
      </svg>{busy ? "Готовим PDF…" : compare ? "Скачать сравнительное КП" : "Скачать КП в PDF"}
    </button>
    <ShareProposal path={path} key={path} source={source} />
    {failed && <p role="alert">Не удалось подготовить PDF. Обновите страницу и проверьте выбранное оборудование.</p>}
  </div>;
}
