"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { QuoteDownload } from "../components/QuoteDownload";
import { RequestLink } from "../components/RequestLink";
import type { ShopProduct } from "@/lib/shop-catalog";
import styles from "./DeliveryQuote.module.css";

type Choice = Pick<ShopProduct, "code" | "name" | "free" | "price">;

export default function DeliveryQuote({ items }: { items: Choice[] }) {
  const [code, select] = useState("");
  const [city, setCity] = useState("");
  const item = items.find(row => row.code === code);
  const destination = city.trim();
  const task = [
    item ? "Интересует " + item.name + ", код " + item.code + "." : "Помогите подобрать оборудование Sanremo.",
    destination ? "Нужна доставка в город " + destination + "." : "Хочу согласовать получение оборудования.",
    "Прошу подтвердить наличие, срок отгрузки, стоимость доставки, условия гарантии и сервис в регионе.",
  ].join("\n");

  return <section className={styles.quote} id="delivery-quote">
    <div>
      <h2>Сколько стоит доставка в ваш город?</h2>
      <p>Цена в каталоге указана за оборудование. Менеджер уточнит стоимость перевозки по габаритам и весу выбранного исполнения до оплаты счёта.</p>
      <p>Для доставки по Москве укажите адрес и условия разгрузки. Для Санкт-Петербурга и других городов уточните, где удобнее принять машину — на терминале перевозчика или у входа в заведение.</p>
      <p>Забрать заказ можно <a href="/delivery/">со склада в Домодедово</a> после подтверждения готовности.</p>
      <p><a href="/order-terms/">Заказ и оплата</a> · <a href="/service/#request">Сервис и гарантия</a></p>
    </div>
    <div>
      <label className="field"><span>Оборудование</span>
        <select value={code} onChange={event => select(event.target.value)}>
          <option value="">Нужна помощь с выбором</option>
          {items.map(row => <option key={row.code} value={row.code}>{row.name} · {row.code}</option>)}
        </select>
      </label>
      {item && <p role="status">{item.name} · Код {item.code} · {item.free > 0 ? "В наличии" : "Под заказ"} · {formatPrice(item.price)}</p>}
      {item && <QuoteDownload key={item.code} source="prices" items={[{code:item.code,quantity:1,expectedPrice:item.price}]} />}
      <label className="field"><span>Город доставки</span>
        <input autoComplete="address-level2" placeholder="Например, Казань" value={city} maxLength={100} onChange={event => setCity(event.target.value)} />
      </label>
      <div className={styles.cities} role="group" aria-label="Быстрый выбор города">
        {["Москва", "Санкт-Петербург"].map(name => <button key={name} type="button" aria-pressed={destination === name} onClick={() => setCity(name)}>{name}</button>)}
      </div>
      <RequestLink origin="delivery" city={destination} className="btn btn-solid" task={task}>Перейти к запросу доставки</RequestLink>
    </div>
  </section>;
}
