"use client";
import { useEffect, useState } from "react";
import { parseProposal, proposalEvent, proposalOrigin } from "@/lib/shared-quote";
import { resolveQuote, type QuoteCatalog } from "@/lib/quote";
import { formatPrice } from "@/lib/format";
import { QuoteDownload } from "../components/QuoteDownload";
import { LeadForm } from "../components/LeadForm";
import { leasePreferences } from "../leasing/equipment-cost.mjs";
import SkuImage from "../components/SkuImage";
import styles from "./ProposalView.module.css";

async function load(hash:string, signal:AbortSignal) {
  const selection = parseProposal(hash);
  if (!selection) throw Error("selection");
  const response = await fetch("/shop/catalog.json",{cache:"no-store",signal});
  if (!response.ok) throw Error("catalog");
  const data:QuoteCatalog = await response.json();
  return {...selection, ...resolveQuote(selection.items,data), date:data.priceDate};
}

export function ProposalView({hash}:{hash:string}) {
  const [quote,setQuote] = useState<Awaited<ReturnType<typeof load>>>();
  const [failed,setFailed] = useState(false);
  const [lease,setLease] = useState(false);
  useEffect(()=>{
    const controller = new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    let active=true;
    load(hash,controller.signal).then(result=>{
      if (!active) return;
      setQuote(result);
      setLease(Boolean(result.terms));
      proposalEvent(proposalOrigin(),"opened");
    }).catch(()=>{
      if (!active) return;
      setFailed(true);
      proposalEvent(proposalOrigin(),"unavailable");
    }).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;clearTimeout(timeout);controller.abort();};
  },[hash]);
  if (failed) return <section role="alert"><p>Не удалось открыть комплект. Проверьте ссылку и подключение. Если исполнение снято с продажи, менеджер поможет подобрать замену.</p>
    <a className="btn" href="/contacts/#request">Связаться с менеджером</a> <a className="btn" href="/cart/">Моя корзина</a></section>;
  if (!quote) return <p role="status">Проверяем цены и наличие…</p>;
  const {rows,total,terms,date}=quote;
  const wishes=terms ? leasePreferences(total,terms.advance,terms.months) : "";
  const intent=lease ? "Расчёт лизинга" : "Счёт на оплату";
  const task=[intent,rows.map(r=>r.code+" × "+r.quantity+" шт.").join(", "),formatPrice(total),lease?wishes:""].filter(Boolean).join(". ");
  return <section className={styles.layout}>
    <div>
      <p>Цены на {date.slice(0,10).split("-").reverse().join(".")}. Состав по ссылке сохранён отдельно от вашей корзины.</p>
      {rows.map(p=><article key={p.code} className={styles.line}>
        <a href={p.url} className={styles.photo} aria-label={p.name}><SkuImage src={p.image} alt={p.name} groups={null}/></a>
        <div><h2><a href={p.url}>{p.name}</a></h2>
          <p>Код {p.code} · {p.free>=p.quantity?"В наличии":"Срок поставки уточнит менеджер"}</p>
          <p>{p.quantity} шт. × {formatPrice(p.price)}</p>
          <strong>{formatPrice(p.sum)}</strong></div>
      </article>)}
      <a className={styles.back} href="/cart/">Моя корзина →</a>
    </div>
    <aside className={styles.summary}>
      <p className="eyebrow">Итого за оборудование</p>
      <strong className={styles.total}>{formatPrice(total)}</strong>
      {wishes && <p>{wishes}</p>}
      <p>Доставка и монтаж рассчитываются отдельно.</p>
      <QuoteDownload items={rows.map(p=>({code:p.code,quantity:p.quantity,expectedPrice:p.price}))} source="shared" terms={terms} wishes={wishes}/>
      <LeadForm form="contacts" className={styles.form} submitLabel="Отправить запрос">
        <label className="field"><span>Что подготовить</span>
          <select value={lease?"lease":"invoice"} onChange={e=>{
            setLease(e.target.value==="lease");proposalEvent(proposalOrigin(),e.target.value);
          }}><option value="invoice">Счёт на оплату</option><option value="lease">Расчёт лизинга</option></select>
        </label>
        <input type="hidden" name="task" value={task} />
        <label className="field"><span>Имя</span><input name="name" autoComplete="name" required maxLength={100}/></label>
        <label className="field"><span>Телефон или почта</span><input name="contact" required maxLength={160}/></label>
        <label className={styles.agree}><input name="consent" type="checkbox" value="yes" required/><span>Согласен на <a href="/privacy/">обработку персональных данных</a></span></label>
        <p>Менеджер свяжется с вами для уточнения реквизитов и сроков.</p>
      </LeadForm>
    </aside>
  </section>;
}
