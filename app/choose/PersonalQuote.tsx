"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";
import type { ShopProduct } from "@/lib/shop-catalog";
import { budgetLeasePath } from "../leasing/equipment-cost.mjs";
import { QuoteDownload } from "../components/QuoteDownload";
import { RequestLink } from "../components/RequestLink";
import styles from "./PersonalQuote.module.css";

export type Equipment = Pick<ShopProduct, "code" | "name" | "price" | "free" | "url">;

function label(item: Equipment) {
  return [item.name, item.code, formatPrice(item.price), item.free > 0 ? "В наличии" : "Под заказ"].join(" · ");
}

export function PersonalQuote({ machines, grinders, limit, task }: {
  machines: Equipment[]; grinders: Equipment[]; limit: number; task: string;
}) {
  const [sku, select] = useState("");
  const [extra, add] = useState("");
  const machine = machines.find(m => m.code === sku) ?? machines[0];
  if (!machine) return null;
  const grinder = grinders.find(m => m.code === extra);
  const items = grinder ? [machine, grinder] : [machine];
  const total = machine.price + (grinder?.price ?? 0);
  const leasing = grinder ? budgetLeasePath(machine.code, "1", grinder.code, "1") : "/leasing/?sku=" + machine.code + "#leasing-calculator";

  return <section className={styles.box} id="personal-quote">
    <div className={styles.fields}>
      <h3>Коммерческое предложение по подбору</h3>
      <p>В список вошли исполнения рекомендованных моделей, которые подходят по вашим условиям. Бюджет и ширина указаны для кофемашины.</p>
      <label className="field"><span>Исполнение кофемашины</span>
        <select value={machine.code} onChange={event => select(event.target.value)}>
          {machines.map(m => <option key={m.code} value={m.code}>{label(m)}</option>)}
        </select>
      </label>
      {grinders.length > 0 && <label className="field"><span>Кофемолка к комплекту</span>
        <select value={extra} onChange={event => add(event.target.value)}>
          <option value="">Без кофемолки</option>
          {grinders.map(m => <option key={m.code} value={m.code}>{label(m)}</option>)}
        </select>
      </label>}
    </div>
    <div className={styles.fields}>
      <div role="status">
        {items.map(item => <p key={item.code}><a href={item.url}>{item.name}</a><br/>{item.code} · {formatPrice(item.price)} · {item.free > 0 ? "В наличии" : "Под заказ"}</p>)}
        <strong>Итого {formatPrice(total)}</strong>
        {total > limit && <p>С кофемолкой комплект дороже указанного бюджета на {formatPrice(total - limit)}.</p>}
      </div>
      <QuoteDownload key={machine.code + extra} items={items.map(i=>({code:i.code, quantity:1, expectedPrice:i.price}))} source="chooser" />
      <RequestLink className="btn btn-solid" origin="selection" model={machine.name}
        task={["Прошу подтвердить поставку", ...items.map(i=>label(i)+" × 1 шт."), "Итого "+formatPrice(total), task].join("\n")}>Уточнить поставку комплекта</RequestLink>
      <a className="btn" href={leasing}>Рассчитать лизинг</a>
    </div>
  </section>;
}
