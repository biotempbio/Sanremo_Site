import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { ModelCommercialSummary } from "../components/ModelCommercialSummary";
import { models, modelPath } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata("/prices/", {
  title: "Цены и наличие кофемашин Sanremo",
  description: "Цены на кофемашины Sanremo в России: сравните конфигурации, проверьте наличие по артикулу и откройте карточку модели Sanremo.",
});

export default function PricesPage() {
  return <><Header /><Crumbs items={[{ href: "/", label: "Главная" }, { label: "Цены и наличие" }]} />
    <main><section className="section wrap">
      <div className="sec-head"><div><p className="eyebrow">Каталог Sanremo</p><h1 style={{fontSize:"clamp(34px,4vw,62px)"}}>Цены и наличие</h1></div>
        <div><p className="lead">Сравните версии, цены и наличие. Для покупки по графику <a href="/leasing/">рассчитайте платёж по лизингу</a>.</p></div></div>
      <div className="table-scroll">
        <table className="data prices-table">
          <thead><tr><th>Модель</th><th>Конфигурации</th><th>Цена и наличие</th><th></th></tr></thead>
          <tbody>{models.map(model => (
            <tr key={model.slug}>
              <td><b><a href={modelPath(model)}>{model.name}</a></b><small className="prices-mobile-config">Конфигураций: {model.skuCount}</small></td>
              <td>{model.skuCount}</td>
              <td><ModelCommercialSummary slug={model.slug} /></td>
              <td><a className="link-arrow" href={modelPath(model)}>Карточка модели</a></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section></main><Footer /></>;
}
