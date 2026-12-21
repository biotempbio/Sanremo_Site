"use client";

import { comparisonPath, proposalEvent, selectionPath } from "@/lib/shared-quote";
import { comparisonFacts } from "@/lib/comparison-quote";
import { QuoteDownload } from "../components/QuoteDownload";
import styles from "./Quote.module.css";
import { useEffect, useState } from "react";
import Image from "next/image";
import { AVAILABILITY_LABEL, models, skuHeroMedia, VOLUME_BANDS, architectureForModel, familyBySlug, modelBySlug, modelPath, money, skusOfModel } from "@/lib/catalog";
import { compareEditorialSkus, editorialOffer } from "@/lib/editorial-offers";
import { pluralize } from "@/lib/format";

const defaults = ["zoe-competition", "d8", "f18-sb"];

const volumeEdges = [0, 100, 200, 300, 500];
function flowRange(slug: string) {
  const indexes = VOLUME_BANDS.flatMap((band, index) => band.models.includes(slug) ? [index] : []);
  if (!indexes.length) return "—";
  const first = indexes[0];
  const last = indexes[indexes.length - 1];
  if (first === 0 && last === 0) return "до 100 чашек в день";
  if (first === 4) return "500+ чашек в день";
  const upper = last === 4 ? "500+" : volumeEdges[last + 1];
  return `${first === 0 ? `до ${upper}` : `${volumeEdges[first]}–${upper}`} чашек в день`;
}

function line(slug: string, code?: string) {
  const model = modelBySlug(slug)!;
  const family = familyBySlug(model.family)!;
  const groups = model.groupsAvailable.includes(2) ? 2 : 1;
  const offer = editorialOffer(slug, groups);
  const skus = skusOfModel(slug).filter(s=>s.rrp>0).sort(compareEditorialSkus);
  const first = skus.find(s=>s.code===code) ?? offer?.sku ?? skus[0];
  const facts = first && comparisonFacts(first);
  const media = first && skuHeroMedia(first);
  const stock = first?.free ?? 0;
  const flow = flowRange(slug);
  const controls = first?.control ? first.control.charAt(0).toLocaleUpperCase("ru-RU") + first.control.slice(1) : "";
  return { model, family, stock, first, flow, controls, skus, facts, image: media?.exact ? media.image : null, href: first ? modelPath(model)+"?sku="+first.code+"&groups="+first.groups : modelPath(model), versions: skus.length };

}

export default function CompareClient() {
  const [selected, setSelected] = useState<string[]>(defaults);
  const [picked,setPicked] = useState<Record<string,string>>({});
  const [invalid,setInvalid] = useState(false);
  useEffect(()=>{
    function restore() {
      if (!location.hash.startsWith("#compare=")) return;
      const codes = location.hash.slice(9).split(",");
      const matches = models.flatMap(m=>skusOfModel(m.slug)).filter(s=>s.rrp>0);
      const slugs = codes.map(c=>matches.find(s=>s.code===c)?.model ?? "");
      if (!comparisonPath(codes) || slugs.includes("") || new Set(slugs).size!==codes.length) {
        setInvalid(true);
        return;
      }
      setInvalid(false);
      setSelected(slugs);
      setPicked(Object.fromEntries(slugs.map((slug,i)=>[slug,codes[i]])));
      proposalEvent("compare","opened");
    }
    restore();
    window.addEventListener("hashchange",restore);
    return ()=>window.removeEventListener("hashchange",restore);
  },[]);
  const cols = selected.map(slug=>line(slug,picked[slug]));
  const items = cols.flatMap(c=>c.first?[{code:c.first.code,quantity:1,expectedPrice:c.first.rrp}]:[]);
  const min = Math.min(...items.map(i=>i.expectedPrice));
  function picker(c:ReturnType<typeof line>) {
    if (!c.first) return null;
    return <div className={styles.picker}>
      <select aria-label={"Исполнение "+c.model.name} value={c.first.code} onChange={e=>{
        setPicked({...picked,[c.model.slug]:e.target.value});
        proposalEvent("compare","variant");
      }}>
        {c.skus.map(s=><option key={s.code} value={s.code}>{s.groups} гр. · {s.color} · {s.code} · {s.free>0?"в наличии":"под заказ"}</option>)}
      </select>
      <span>{c.facts?.finish} · Код {c.first.code}{c.first.vendorCode ? " · Арт. "+c.first.vendorCode : ""}</span>
    </div>;
  }
  function actions(c:ReturnType<typeof line>) {
    if(!c.first)return null;
    return <div className={styles.actions}>
      <strong>{c.first.rrp===min?"Минимальная цена в сравнении":"+"+money(c.first.rrp-min)+" к минимальной цене"}</strong>
      <a className="btn btn-solid" href={selectionPath(c.first.code)} onClick={()=>proposalEvent("compare","select")}>Запросить счёт или лизинг</a>
      <a className="btn" href={c.href}>Открыть исполнение</a>
    </div>;
  }
  function toggle(slug: string) {
    setSelected((current) => {
      if (current.includes(slug)) return current.length > 2 ? current.filter((item) => item !== slug) : current;
      return current.length === 3 ? current : [...current, slug];
    });
  }
  const rows = [
    ["Поток", (c: ReturnType<typeof line>) => c.flow],
    ["Группы", (c: ReturnType<typeof line>) => c.first?.groups === 1 ? "1 · отдельная задача" : String(c.first?.groups ?? "—")],
    ["Габариты", (c:ReturnType<typeof line>) => c.facts?.dimensions.replace(/ мм$/, " мм (Ш × В × Г)") || "Уточнить"],
    ["Подключение", (c:ReturnType<typeof line>) => c.facts?.connection || "Уточнить"],
    ["Бойлеры", (c: ReturnType<typeof line>) => architectureForModel(c.model)],
    ["Управление", (c: ReturnType<typeof line>) => c.controls || c.model.version || "—"],
    ["Возможности", (c: ReturnType<typeof line>) => c.first?.options.join(" · ") || "Базовая комплектация"],
    ["Исполнения", (c: ReturnType<typeof line>) => `${c.versions} ${pluralize(c.versions, "исполнение", "исполнения", "исполнений")}`],
    ["Наличие", (c: ReturnType<typeof line>) => c.first ? AVAILABILITY_LABEL[c.first.availability] : "—"],
  ] as const;

  if (invalid) return <p role="alert">Состав сравнения недоступен. <a href="/compare/">Выбрать машины заново</a></p>;
  return <>
    <div className="chips" style={{ marginTop: 28 }}>
      {models.filter(m=>skusOfModel(m.slug).some(s=>s.rrp>0)).map((item) => <button key={item.slug} type="button" aria-pressed={selected.includes(item.slug)} disabled={selected.includes(item.slug) ? selected.length===2 : selected.length===3} className={selected.includes(item.slug) ? "btn btn-solid" : "btn"} onClick={() => toggle(item.slug)}>{item.name}</button>)}
    </div>
    <p className="tiny" style={{ marginTop: 12 }}>{selected.length === 3 ? "Выбрано три линейки — снимите одну, чтобы добавить другую" : "Можно добавить ещё одну линейку"}</p>
    {items.length===cols.length && <section className={styles.panel} aria-label="Сравнительное предложение">
      <div><h2>Сравнительное КП в PDF</h2><p>Выберите исполнения ниже. В документе будут цены, наличие и разница в стоимости. Чтобы запросить счёт или лизинг, выберите одну машину.</p></div>
      <QuoteDownload items={items} source="compare" />
    </section>}
    <div className="table-scroll compare-desktop" style={{ marginTop: 30 }}><table className="data" style={{ minWidth: 860 }}>
      <thead><tr><th style={{ width: 190 }} />{cols.map((c) => <th key={c.model.slug} style={{ verticalAlign: "top", minWidth: 250 }}>
        {c.image && <Image src={c.image} alt={`Sanremo ${c.model.name}`} width={520} height={340} style={{ width: "100%", height: 170, objectFit: "contain", background: "var(--gray)" }} />}
        <p className="eyebrow" style={{ margin: "16px 0 7px" }}>{c.family.tagline}</p><h2 style={{ fontSize: 28 }}>{c.facts?.model ?? c.model.name}</h2>
        <p style={{ margin: "10px 0 4px" }}><b>{c.first ? money(c.first.rrp) : "Цена по запросу"}</b></p><p className="tiny" style={{ margin: 0 }}>{c.stock > 0 ? `На складе в Москве: ${c.stock}` : "Под заказ · 6–8 недель"}</p>
        {picker(c)}{actions(c)}
      </th>)}</tr></thead>
      <tbody>{rows.map(([label, value]) => <tr key={label}><td className="eyebrow">{label}</td>{cols.map((c) => <td key={c.model.slug}>{value(c)}</td>)}</tr>)}</tbody>
    </table></div>
    <div className="compare-mobile" aria-label="Сравнение выбранных линеек">
      {cols.map((c) => <article className="compare-mobile-card" key={c.model.slug}>
        <div className="compare-mobile-head">
          {c.image && <Image src={c.image} alt={`Sanremo ${c.model.name}`} width={520} height={340} />}
          <div><p className="eyebrow">{c.family.tagline}</p><h2>{c.facts?.model ?? c.model.name}</h2><p className="compare-mobile-price">{c.first ? money(c.first.rrp) : "Цена по запросу"}</p>
            <p className="small">{c.stock > 0 ? "На складе в Москве" : "Под заказ · 6–8 недель"}</p></div>
        </div>
        {picker(c)}
        <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value(c)}</dd></div>)}</dl>
        {actions(c)}
      </article>)}
    </div>
  </>;
}
