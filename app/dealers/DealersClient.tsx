"use client";

import { useEffect, useMemo, useState } from "react";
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

const SERVICES = ["Продажа", "Демонстрация", "Обучение", "Монтаж", "Гарантийный сервис", "Запчасти"];

export default function DealersClient({
  dealers, cities,
}: { dealers: DealerRow[]; cities: { city: string; count: number }[] }) {
  const [q, setQ] = useState("");
  const [city, setCity] = useState<string>("");
  const [showroomOnly, setShowroomOnly] = useState(false);
  const [urlReady, setUrlReady] = useState(false);

  useEffect(() => {
    const requestedCity = new URLSearchParams(window.location.search).get("city");
    setShowroomOnly(new URLSearchParams(window.location.search).get("filter") === "showroom");
    if (requestedCity && cities.some((item) => item.city === requestedCity)) {
      setCity(requestedCity);
      setQ(requestedCity);
    }
    setUrlReady(true);
  }, [cities]);

  useEffect(() => {
    if (!urlReady) return;
    const params = new URLSearchParams(window.location.search);
    if (showroomOnly) params.set("filter", "showroom"); else params.delete("filter");
    window.history.replaceState(null, "", `${window.location.pathname}${params.size ? `?${params}` : ""}`);
  }, [showroomOnly, urlReady]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return dealers.filter((d) => {
      if (city && d.city !== city) return false;
      if (showroomOnly && !d.showroom) return false;
      if (!needle) return true;
      return (
        d.name.toLowerCase().includes(needle) ||
        (d.city ?? "").toLowerCase().includes(needle) ||
        (d.address ?? "").toLowerCase().includes(needle)
      );
    });
  }, [dealers, q, city, showroomOnly]);

  return (
    <div className="dealers">
      <aside className="filters">
        <label className="field">
          <span>Поиск по городу или названию</span>
          <input value={q} onChange={(e) => { setQ(e.target.value); setCity(""); }} placeholder="Москва, Казань, Торговый Дизайн…" />
        </label>

        <div className="filter-group">
          <h4>Города · {cities.length}</h4>
          <div className="chips">
            {cities.map((c) => (
              <button key={c.city} className="chip" aria-pressed={city === c.city}
                      onClick={() => { const next = city === c.city ? "" : c.city; setCity(next); setQ(next); }}>
                {c.city} · {c.count}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <h4>Услуги</h4>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={showroomOnly} onClick={() => setShowroomOnly(!showroomOnly)}>Официальный шоурум · {dealers.filter((d) => d.showroom).length}</button>
            {SERVICES.map((s) => <span className="tag" key={s}>{s}</span>)}
          </div>
        </div>

      </aside>

      <div>
        <p className="small" style={{ marginBottom: 16 }}>
          Найдено партнёров: <b>{filtered.length}</b> из {dealers.length}
          {city ? <> · город: <b>{city}</b></> : null}
        </p>

        {filtered.length === 0 ? (
          <div className="empty">
            <h3>В этом городе авторизованного партнёра пока нет</h3>
            <p className="small" style={{ maxWidth: "46ch", margin: "10px auto 18px" }}>
              Оставьте заявку с указанием региона и задачи — её примет отдел продаж BIO и предложит
              ближайший вариант поставки, монтажа и обслуживания.
            </p>
            <a className="btn btn-solid" href="/contacts/">Оставить заявку в BIO</a>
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
                      {contact.phone ? <p className="small" style={{ margin: 0 }}><a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}>{contact.phone}</a></p> : null}
                      {contact.email ? <p className="small" style={{ margin: 0 }}><a href={`mailto:${contact.email}`}>{contact.email}</a></p> : null}
                    </div>
                  ))}
                  <div className="chips">
                    <span className="tag">Продажа</span>
                    <span className="tag">Консультация</span>
                  </div>
                  <div className="card-foot">
                    {d.showroom && d.address ? <a className="link-arrow" href={`https://yandex.ru/maps/?text=${encodeURIComponent(d.address)}`} target="_blank" rel="noopener noreferrer">Официальный шоурум на карте</a> : null}
                    {d.site ? (
                      <a className="link-arrow" href={d.site} target="_blank" rel="noopener noreferrer" data-dealer-link>
                        Сайт дилера →
                      </a>
                    ) : d.contacts?.[0]?.phone ? (
                      <a className="link-arrow" href={`tel:${d.contacts[0].phone.replace(/[^+\d]/g, "")}`}>Позвонить дилеру →</a>
                    ) : (
                      <a className="link-arrow" href="/contacts/">Запросить контакт →</a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .dealers { display: grid; grid-template-columns: minmax(0,300px) minmax(0,1fr); gap: clamp(20px,3vw,52px); align-items: start; }
        @media (max-width: 980px) { .dealers { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
