"use client";
import { useState } from "react";
import { proposalEvent } from "@/lib/shared-quote";
import type { QuoteSource } from "@/lib/quote";
import styles from "./QuoteDownload.module.css";

export function ShareProposal({path, source}: {path:string; source:QuoteSource}) {
  const [result,setResult] = useState("");
  async function copy() {
    const url = new URL(path,location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setResult("Ссылка скопирована. Получатель увидит цены на момент открытия.");
      proposalEvent(source,"copied");
    } catch {
      setResult(url);
      proposalEvent(source,"manual_copy");
    }
  }
  if (!path) return null;
  return <>
    <button type="button" className={styles.share} onClick={copy} data-share-proposal="">
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M10 14l4-4M7 12l-2 2a4 4 0 0 0 6 6l3-3M17 12l2-2a4 4 0 0 0-6-6l-3 3"/>
      </svg>{source==="compare"?"Поделиться сравнением":"Поделиться КП"}
    </button>
    <div role="status" className={styles.notice}>{result.startsWith("http") ?
      <label>Скопируйте ссылку на КП<input readOnly value={result} onFocus={e=>e.currentTarget.select()} /></label> : result}</div>
  </>;
}
