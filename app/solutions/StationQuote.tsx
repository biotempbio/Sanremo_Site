"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";
import type { ShopProduct } from "@/lib/shop-catalog";
import { RequestLink } from "../components/RequestLink";
import { budgetLeasePath, packageCost } from "../leasing/equipment-cost.mjs";
import styles from "./StationQuote.module.css";

export function StationQuote({ format, title, hint, machines, mill }: {
  format: string; title: string; hint: string; machines: ShopProduct[]; mill: ShopProduct;
}) {
  const [code, setCode] = useState("");
  const [ownMill, setOwnMill] = useState(false);
  const [cups, setCups] = useState("");
  const [minutes, setMinutes] = useState("");
  const windowValid = /^[1-9]\d{0,3}$/.test(cups) && /^[1-9]\d{0,2}$/.test(minutes);
  const peak = windowValid ? cups + " напитков за " + minutes + " мин. В среднем за этот период — " +
    (Number(cups) * 60 / Number(minutes)).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + " напитков в час." : "";
  const machine = machines.find(item => item.code === code) ?? machines[0];
  const items = ownMill ? [machine] : [machine, mill];
  const sum = packageCost(items.map(item => ({ price: item.price, quantity: "1" })));
  if (sum.state !== "ready") return null;
  const task = [
    title,
    peak && "Пиковая нагрузка — " + peak,
    ...items.map(item => item.name + ", артикул " + item.article + ", код " + item.code + " — 1 шт."),
    ownMill && "Кофемолка уже есть.",
    "Стоимость оборудования по каталогу — " + formatPrice(sum.total) + ".",
    "Прошу подтвердить наличие и срок поставки. Отдельно укажите стоимость доставки, водоподготовки и монтажа.",
  ].filter(Boolean).join("\n");
  return <section id="station-quote" className={"wrap section-tight solution-section " + styles.quote}>
    <div>
      <h2>{title}</h2>
      <p>{hint}</p>
      {format === "ofis" && <p><a className="link-arrow" href="/guide/rozhkovaya-kofemashina-ili-superavtomat/">Сравнить два способа приготовления →</a></p>}
      <details className={styles.peak}>
        <summary>Сколько напитков нужно в час?</summary>
        <p className="small">{format === "otel" ? "Возьмите самый загруженный отрезок завтрака на одной стойке." : "Возьмите самый загруженный отрезок смены."} Например, 30 напитков за 15 минут — это темп 120 напитков в час.</p>
        <div>
          <label className="field"><span>Напитков</span><input inputMode="numeric" maxLength={4} value={cups} onChange={e => setCups(e.target.value)} /></label>
          <label className="field"><span>За сколько минут</span><input inputMode="numeric" maxLength={3} value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
        </div>
        <p aria-live="polite" className="small">{peak ? peak + " Добавим нагрузку в запрос. Менеджер проверит, справится ли выбранная машина с вашим меню." : cups || minutes ? "Заполните оба поля целыми числами больше нуля." : "Темп заказов поможет подобрать число групп и оценить загрузку бариста."}</p>
      </details>
      <label className="field"><span>Исполнение кофемашины</span>
        <select value={machine.code} onChange={event => setCode(event.target.value)}>
          {machines.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
      </label>
      <label className={styles.toggle}><input type="checkbox" checked={ownMill} onChange={event => setOwnMill(event.target.checked)} />Кофемолка уже есть</label>
    </div>
    <div className={styles.summary}>
      <div aria-live="polite" aria-atomic="true">
        {items.map(item => <div key={item.code} className={styles.line}>
          <div><a href={item.url}>{item.name}</a><div className="small">{item.free > 0 ? "В наличии" : "Под заказ"} · {item.article}</div></div>
          <strong>{formatPrice(item.price)}</strong>
        </div>)}
        <div className={styles.line}><strong>За оборудование</strong><strong>{formatPrice(sum.total)}</strong></div>
      </div>
      <p className="small">Доставку, водоподготовку и монтаж нужно рассчитать отдельно. Срок поставки подтвердит менеджер.</p>
      <div className="solution-actions">
        <RequestLink origin="station" task={task} className="btn btn-solid">Запросить предложение</RequestLink>
        {!ownMill && <a className="btn" href={budgetLeasePath(machine.code, "1", mill.code, "1")}>Комплект в лизинг</a>}
      </div>
    </div>
  </section>;
}
