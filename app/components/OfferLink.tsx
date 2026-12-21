"use client";

import { useState } from "react";
import styles from "./OfferLink.module.css";

export function OfferLink({ code, part = false }: { code: string; part?: boolean }) {
  // Construct from a catalog identifier only. Never copy tracking, draft or form data.
  const [result, setResult] = useState("");
  async function copy() {
    const url = new URL(part ? "/parts/" : location.pathname, location.origin);
    url.searchParams.set(part ? "q" : "sku", code);
    if (part) url.hash = "all-parts";
    try {
      await navigator.clipboard.writeText(url.href);
      setResult("Ссылка скопирована");
      const id = process.env.NEXT_PUBLIC_METRIKA_ID;
      if (id && location.hostname === "sanremomachines.ru") {
        try { window.ym?.(Number(id), "params", { offer_link: part ? "part" : "machine" }); } catch { /* Optional analytics */ }
      }
    } catch { setResult(url.href); }
  }
  return <div className={styles.share}>
    <button type="button" onClick={copy}>Скопировать ссылку на {part ? "деталь" : "исполнение"}</button>
    <span role="status">{result.startsWith("https:") || result.startsWith("http:")
      ? <input aria-label="Ссылка для копирования" readOnly value={result} onFocus={e => e.currentTarget.select()} />
      : result}</span>
  </div>;
}
