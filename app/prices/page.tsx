import DeliveryQuote from "./DeliveryQuote";
import { PriceChooser } from "./PriceChooser";
import { shopProducts } from "@/lib/shop-catalog";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { ModelCommercialSummary } from "../components/ModelCommercialSummary";
import { models, modelPath, skuByCode } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata("/prices/", {
  title: "Купить кофемашину Sanremo — цены, наличие и доставка по России",
  description: "Цены на кофемашины Sanremo в России: сравните конфигурации, проверьте наличие по артикулу и откройте карточку модели Sanremo.",
});

export default function PricesPage() {
  return <><Header /><Crumbs items={[{ href: "/", label: "Главная" }, { label: "Цены и наличие" }]} />
    <main><section className="section wrap">
      <div className="sec-head"><div><p className="eyebrow">Каталог Sanremo</p><h1>Цены и наличие</h1></div>
        <div><p className="lead">Сравните версии, цены и наличие. Для покупки по графику <a href="/leasing/">рассчитайте платёж по лизингу</a>. Для своего города <a href="#delivery-quote">запросите расчёт доставки</a>.</p></div></div>
      <PriceChooser machines={shopProducts().filter(item => item.free > 0 && !item.url.startsWith("/products/x-one/"))
        .sort((a,b) => a.price - b.price).map(({name,price,code,url})=>({name,price,code,url,groups:skuByCode(code)?.groups ?? null}))} />
      <h2>Все модели и исполнения</h2>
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
      <DeliveryQuote items={shopProducts().map(({code,name,free}) => ({code,name,free}))} />
    </section></main><Footer /></>;
}
