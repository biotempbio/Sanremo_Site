"use client";

import { useState } from "react";
import type { ShopProduct } from "@/lib/shop-catalog";
import { formatPrice } from "@/lib/format";
import { QuoteDownload } from "../components/QuoteDownload";
import { RequestLink } from "../components/RequestLink";

export function PriceChooser({ machines }: {machines: (Pick<ShopProduct, "name"|"price"|"code"|"url"> & {model: string; groups: number | null})[]}) {
  const [value,setValue] = useState("500000");
  const limit = Number(value);
  const [groups, setGroups] = useState("");
  const [model, setModel] = useState("");
  const names = [...new Set(machines.map(item=>item.model).filter(Boolean))].sort();
  const candidates = machines.filter(item=>!model || item.model===model);
  const groupOptions = [...new Set(candidates.flatMap(item => item.groups ? [item.groups] : []))].sort((a,b) => a-b);
  const filtered = candidates.filter(item => !groups || item.groups === Number(groups));
  const preference = (model ? " Модель — " + model + "." : "") + (groups ? " Число групп — " + groups + "." : "");
  const choices = filtered.filter(item => item.price <= limit);
  const valid = Number.isSafeInteger(limit) && limit > 0;
  const nearest = filtered.find(item => item.price > limit);
  const visible = choices.length ? choices : nearest ? [nearest] : [];
  return <section className="section-tight" id="machine-budget">
    <h2>Какая кофемашина есть в наличии в пределах бюджета?</h2>
    <p>Укажите сумму на машину без кофемолки и монтажа. Для всей стойки можно <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">собрать смету кофейни</a>.</p>
    <div className="grid g3">
    <label className="field"><span>Бюджет на кофемашину, ₽</span>
      <input type="number" min="1" inputMode="numeric" value={value} onChange={e=>setValue(e.target.value)} />
    </label>
    <label className="field"><span>Модель в наличии</span>
      <select value={model} onChange={event=>{setModel(event.target.value);setGroups("");}}>
        <option value="">Все модели</option>
        {names.map(name=><option key={name}>{name}</option>)}
      </select>
    </label>
    <label className="field"><span>Число групп</span>
      <select value={groups} onChange={event => setGroups(event.target.value)}>
        <option value="">Любое</option>
        {groupOptions.map(group => <option key={group} value={group}>{group}</option>)}
      </select>
    </label>
    </div>
    <div className="solution-actions">
      {[400000,500000,600000,700000,1500000].map(sum=><button key={sum} className="btn" type="button" aria-pressed={limit===sum} onClick={()=>setValue(String(sum))}>До {formatPrice(sum)}</button>)}
      {(model || groups || value!=="500000") && <button className="btn" type="button" onClick={()=>{setValue("500000");setGroups("");setModel("");}}>Сбросить</button>}
    </div>
    <p role="status">{!valid ? "Введите сумму в целых рублях." : choices.length ? `Подходящих исполнений в наличии: ${choices.length}` : nearest ? `В этом бюджете машин в наличии нет. Ближайший вариант дороже на ${formatPrice(nearest.price-limit)}.` : "Сейчас нет доступных исполнений."}</p>
    {valid && <><div className="grid g3">{visible.map(item=><div key={item.code}>
      <a href={item.url}><b>{item.name}</b></a>
      <p>{formatPrice(item.price)} · код {item.code} · {limit>=item.price?"остаток бюджета":"сверх бюджета"} {formatPrice(Math.abs(limit-item.price))}</p>
      <QuoteDownload source="prices" items={[{code:item.code,quantity:1,expectedPrice:item.price}]} />
      <RequestLink origin="budget" model={item.model} className="link-arrow" task={`Прошу предложение на ${item.name}, код ${item.code}. Цена ${formatPrice(item.price)}. Бюджет на машину ${formatPrice(limit)}.${preference}`}>Запросить предложение →</RequestLink>
    </div>)}</div>
    {!choices.length && <RequestLink origin="budget" className="btn" task={`Помогите подобрать кофемашину в пределах ${formatPrice(limit)}. Уточните срок поставки.${preference}`}>Подобрать в моём бюджете</RequestLink>}</>}
  </section>;
}
