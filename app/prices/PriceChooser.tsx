"use client";

import { useState } from "react";
import type { ShopProduct } from "@/lib/shop-catalog";
import { formatPrice } from "@/lib/format";
import { RequestLink } from "../components/RequestLink";

export function PriceChooser({ machines }: {machines: Pick<ShopProduct, "name"|"price"|"code"|"url">[]}) {
  const [value,setValue] = useState("500000");
  const limit = Number(value);
  const choices = machines.filter(item => item.price <= limit);
  const valid = Number.isSafeInteger(limit) && limit > 0;
  const nearest = machines.find(item => item.price > limit);
  const visible = choices.length ? choices : nearest ? [nearest] : [];
  return <section className="section-tight" id="machine-budget">
    <h2>Какая кофемашина есть в наличии в пределах бюджета?</h2>
    <p>Укажите сумму на машину без кофемолки и монтажа. Для всей стойки можно <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">собрать смету кофейни</a>.</p>
    <label className="field" style={{maxWidth:320}}><span>Бюджет на кофемашину, ₽</span>
      <input type="number" min="1" inputMode="numeric" value={value} onChange={e=>setValue(e.target.value)} />
    </label>
    <div className="solution-actions">
      {[500000,750000,1000000].map(sum=><button key={sum} className="btn" type="button" aria-pressed={limit===sum} onClick={()=>setValue(String(sum))}>До {formatPrice(sum)}</button>)}
    </div>
    <p role="status">{!valid ? "Введите сумму в целых рублях." : choices.length ? `Подходящих исполнений в наличии: ${choices.length}` : nearest ? `В этом бюджете машин в наличии нет. Ближайший вариант дороже на ${formatPrice(nearest.price-limit)}.` : "Сейчас нет доступных исполнений."}</p>
    {valid && <><div className="grid g3">{visible.map(item=><div key={item.code}>
      <a href={item.url}><b>{item.name}</b></a>
      <p>{formatPrice(item.price)}</p>
      <RequestLink origin="budget" className="link-arrow" task={`Прошу предложение на ${item.name}, код ${item.code}. Цена ${formatPrice(item.price)}. Бюджет на машину ${formatPrice(limit)}.`}>Запросить предложение →</RequestLink>
    </div>)}</div>
    {!choices.length && <RequestLink origin="budget" className="btn" task={`Помогите подобрать кофемашину в пределах ${formatPrice(limit)}. Уточните срок поставки.`}>Подобрать в моём бюджете</RequestLink>}</>}
  </section>;
}
