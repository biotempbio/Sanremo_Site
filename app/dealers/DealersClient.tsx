"use client";

import { useEffect, useMemo, useState } from "react";
import { RequestLink } from "../components/RequestLink";
import type { DealerContact } from "@/lib/catalog";

export interface DealerRow {
  contacts?: DealerContact[];
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  city: string | null;
  address: string | null;
  site: string | null;
  showroom: boolean;
}

function searchable(value: string) {
  return value.toLowerCase().replace(/ё/g, "е").replace(/[^а-яa-z0-9]+/g, " ").trim();
}

const aliases: Record<string, string> = {
  "спб": "санкт петербург",
  "питер": "санкт петербург",
  "мск": "москва",
  "екб": "екатеринбург",
  "нск": "новосибирск",
  "крд": "краснодар",
};

export default function DealersClient({
  dealers, cities, products,
}: { dealers: DealerRow[]; products: {code:string; article:string; name:string; url:string; model?:string}[]; cities: { city: string; count: number }[] }) {
  const [code, setCode] = useState("");
  const [q, setQ] = useState("");
  const [city, setCity] = useState<string>("");
  const [showroomOnly, setShowroomOnly] = useState(false);
  const [urlReady, setUrlReady] = useState(false);

  const product = products.find(item => item.code === code);
  useEffect(() => {
    setCode(new URLSearchParams(window.location.search).get("sku") || "");
    const requestedCity = new URLSearchParams(window.location.search).get("city");
    setShowroomOnly(new URLSearchParams(window.location.search).get("filter") === "showroom");
    if (requestedCity && cities.some((item) => item.city === requestedCity)) {
      setCity(requestedCity);
    }
    setUrlReady(true);
  }, [cities]);

  useEffect(() => {
    if (!urlReady) return;
    const params = new URLSearchParams(window.location.search);
    if (showroomOnly) params.set("filter", "showroom"); else params.delete("filter");
    if (city) params.set("city", city); else params.delete("city");
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${params.size ? `?${params}` : ""}${window.location.hash}`);
  }, [city, showroomOnly, urlReady]);

  const filtered = useMemo(() => {
    const terms = searchable(q).split(" ").map(term => Object.hasOwn(aliases, term) ? aliases[term] : term);
    return dealers.filter((d) => {
      if (city && (d.city ?? "Уточняется") !== city) return false;
      if (showroomOnly && !d.showroom) return false;
      const text = searchable([d.name, d.city, d.address].join(" "));
      return terms.every(term => text.includes(term));
    });
  }, [dealers, q, city, showroomOnly]);

  // A text search may identify a single city even when the dropdown is empty.
  const onlyCity = filtered[0]?.city;
  const inferred = searchable(q) && onlyCity && filtered.every(d => d.city === onlyCity) ? onlyCity : "";
  const place = (city || inferred) === "Уточняется" ? "" : city || inferred;
  const enquiry = product ? [
    showroomOnly ? "Хочу посмотреть оборудование в шоуруме." : "Подскажите наличие и срок поставки.",
    product.name, "Артикул " + product.article, place && "Город — " + place,
  ].filter(Boolean).join("\n") : "";

  return (
    <div className="dealers" id="partners" style={{ scrollMarginTop: 140 }}>
      <aside className="filters">
        {product && <div className="dealer-selection">
          <p className="eyebrow">Ваш выбор</p>
          <a href={product.url}><strong>{product.name}</strong></a>
          <p className="small">Артикул {product.article}</p>
          <p className="small">Назовите артикул дилеру или отправьте запрос с выбранным исполнением.</p>
          <RequestLink origin="dealer" city={place} model={product.model} task={enquiry} className="btn btn-solid">
            {showroomOnly ? "Запросить показ" : "Уточнить поставку"}
          </RequestLink>
        </div>}
        <label className="field">
          <span>Поиск по городу, дилеру или улице</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="СПб, Хромова, ЦИРИ…" />
        </label>
        <label className="field">
          <span>Город</span>
          <select value={city} onChange={(event) => setCity(event.target.value)}>
            <option value="">Все города</option>
            {cities.map(c => <option key={c.city} value={c.city}>{c.city} · {c.count}</option>)}
          </select>
        </label>
        {!city && !q && <div className="chips">
          {["Москва", "Санкт-Петербург", "Екатеринбург", "Казань", "Новосибирск"].filter(name => cities.some(c => c.city === name)).map(name =>
            <button type="button" className="chip" key={name} onClick={() => setCity(name)}>{name}</button>)}
        </div>}
        <div className="chips">
          <button type="button" className="chip" aria-pressed={showroomOnly} onClick={() => setShowroomOnly(!showroomOnly)}>Официальный шоурум · {dealers.filter(d => d.showroom && (!city || (d.city ?? "Уточняется") === city)).length}</button>
          {(city || showroomOnly || q) && <button className="chip" type="button" onClick={() => { setQ(""); setCity(""); setShowroomOnly(false); }}>Сбросить фильтры</button>}
        </div>
      </aside>

      <div>
        <p className="small" role="status" style={{ marginBottom: 16 }}>
          Найдено партнёров: <b>{filtered.length}</b> из {dealers.length}
          {city ? <> · город: <b>{city}</b></> : null}
        </p>

        {place && !product && filtered.length > 0 && (
          <div className="regional-enquiry">
            <span className="small">{showroomOnly ? "Уточните, какую модель можно посмотреть в работе." : "Уточните срок поставки и условия запуска в вашем городе."}</span>
            <RequestLink origin="dealer" city={place} className="btn"
              task={showroomOnly ? "Хочу согласовать демонстрацию Sanremo. Город — " + place + "." : "Прошу подобрать кофемашину Sanremo и уточнить условия поставки и запуска. Город — " + place + "."}>
              {showroomOnly ? "Согласовать показ" : "Запросить условия"}
            </RequestLink>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="empty">
            <h3>По этим условиям дилеров не найдено</h3>
            <p className="small" style={{ maxWidth: "46ch", margin: "10px auto 18px" }}>
              Сбросьте фильтры или укажите свой город и модель кофемашины в заявке. Менеджер поможет найти партнёра.
            </p>
            <RequestLink className="btn btn-solid" origin="dealer" city={place} model={product?.model} task={[
              showroomOnly ? "Помогите найти шоурум Sanremo" : "Помогите выбрать дилера Sanremo",
              product ? product.name + ", артикул " + product.article : "",
            ].filter(Boolean).join(" · ")}>Запросить подбор дилера</RequestLink>
          </div>
        ) : (
          <div className="grid g3">
            {filtered.map((d, i) => (
              <article className="card" key={`${d.name}-${i}`}>
                <div className="card-body">
                  <p className="eyebrow" style={{ margin: 0 }}>{d.city ?? "Регион уточняется"}</p>
                  <h3>{d.name}</h3>
                  {d.showroom ? <p className="dealer-showroom-badge">Официальный шоурум Sanremo</p> : null}
                  {d.address ? (
                    <p className="small" style={{ margin: 0 }}>{d.address}</p>
                  ) : null}
                  {(d.contacts?.length ? d.contacts : [{ name: d.contactName, phone: d.phone, email: d.email }]).map((contact, index) => (
                    <div key={`${contact.phone ?? contact.email ?? contact.name}-${index}`} style={{ marginTop: index ? 12 : 0 }}>
                      {contact.name ? <p className="small" style={{ margin: 0 }}>{contact.name}</p> : null}
                      {contact.phone ? <p className="small" style={{ margin: 0 }}><a className="dealer-contact" href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}>{contact.phone}</a></p> : null}
                      {contact.email ? <p className="small" style={{ margin: 0 }}><a className="dealer-contact" href={`mailto:${contact.email}${product ? "?subject=" + encodeURIComponent(product.name) + "&body=" + encodeURIComponent([enquiry, place].filter(Boolean).join("\n")) : ""}`}>{contact.email}</a></p> : null}
                    </div>
                  ))}
                  <div className="chips">
                    <span className="tag">Продажа</span>
                    <span className="tag">Консультация</span>
                  </div>
                  {d.city === "Новосибирск" && !product && !showroomOnly && (
                    <div className="regional-d8">
                      <p className="small">Выбираете <a href="/products/d8/d8/">Sanremo D8</a>? Укажите число групп и размеры стойки. Менеджер уточнит исполнение, стоимость и срок поставки.</p>
                      <RequestLink className="link-arrow" origin="dealer" city={d.city} model="D8"
                        task="Интересует Sanremo D8 в Новосибирске. Помогите выбрать исполнение и уточните цену, срок поставки и условия подключения.">
                        Запросить D8 в Новосибирске
                      </RequestLink>
                    </div>
                  )}
                  <div className="card-foot">
                    {d.showroom && d.address ? <a className="link-arrow" href={`https://yandex.ru/maps/?text=${encodeURIComponent(d.address)}`} target="_blank" rel="noopener noreferrer">Официальный шоурум на карте</a> : null}
                    {d.site ? (
                      <a className="link-arrow" href={d.site} target="_blank" rel="noopener noreferrer" data-dealer-link>
                        Сайт дилера →
                      </a>
                    ) : d.contacts?.[0]?.phone ? (
                      <a className="link-arrow" href={`tel:${d.contacts[0].phone.replace(/[^+\d]/g, "")}`}>Позвонить дилеру →</a>
                    ) : (
                      <RequestLink className="link-arrow" task={`Прошу сообщить контакты дилера ${[d.name, d.city].filter(Boolean).join(" · ")}.`}>Запросить контакт →</RequestLink>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .regional-enquiry { display:flex; flex-wrap:wrap; align-items:center; gap:10px 20px; margin-bottom:18px }
        .regional-enquiry span { flex:1 1 240px }
        .regional-enquiry .btn,.regional-d8 .link-arrow { min-height:44px; display:inline-flex; align-items:center; white-space:normal }
        .regional-d8 .small { margin:0 }
        .dealers { display: grid; grid-template-columns: minmax(0,300px) minmax(0,1fr); gap: clamp(20px,3vw,52px); align-items: start; }
        .dealers .filters :is(select, input, button) { min-height: 44px; max-width: 100%; }
        @media (max-width: 980px) { .dealers { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
