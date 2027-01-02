import { InvestmentGaps } from "@/app/components/HorecaReference";
import { BudgetSelection } from "@/app/components/BusinessSelection";
import { RequestLink } from "../components/RequestLink";
import { compareEditorialSkus } from "@/lib/editorial-offers";
import DeliveryQuote from "./DeliveryQuote";
import { PriceChooser } from "./PriceChooser";
import { shopProducts } from "@/lib/shop-catalog";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { ModelCommercialSummary } from "../components/ModelCommercialSummary";
import { models, modelPath, skuByCode, skusOfModel } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata("/prices/", {
  title: "Цены на кофемашины Sanremo в России — наличие и стоимость исполнений",
  description: "Сколько стоит профессиональная кофемашина для бизнеса: цены и наличие Sanremo Zoe, D8, D8 PRO, Café Racer. Сравнение двухгрупповых моделей по бюджету.",
});

export default function PricesPage() {
  return <><Header /><Crumbs items={[{ href: "/", label: "Главная" }, { label: "Цены и наличие" }]} />
    <main><section className="section wrap">
      <div className="sec-head"><div><p className="eyebrow">Каталог Sanremo</p><h1>Цены на кофемашины Sanremo и наличие</h1></div>
        <div><p className="lead"><a href="#price-models">Сравните цены по моделям</a> и откройте нужное исполнение, чтобы проверить наличие. Для покупки в лизинг <a href="/leasing/">соберите комплект и запросите график платежей</a>. <a href="#delivery-quote">Скачайте КП на выбранное исполнение или запросите расчёт доставки</a>.</p></div></div>
      <nav className="solution-actions" aria-label="Цены по моделям и числу групп">
        <a className="btn" href="/products/zoe/zoe-competition/#product-availability">Sanremo Zoe Competition</a>
        <a className="btn" href="/products/d8/d8/#group-offers">Sanremo D8 · 1–3 группы</a>
        <a className="btn" href="/products/d8/d8-pro/#group-offers">Sanremo D8 PRO · 2–3 группы</a>
        <a className="btn" href="/products/cafe-racer/#family-models">Sanremo Café Racer</a>
        <a className="btn" href="/products/f18/f18-sb/#group-offers">Sanremo F18 SB · 2–3 группы</a>
        <a className="btn" href="/guide/dvuhgruppnaya-kofemashina/#two-group-prices">Все двухгруппные модели</a>
      </nav>
      <PriceChooser machines={shopProducts().filter(item => item.free > 0 && !item.url.startsWith("/products/x-one/"))
        .sort((a,b) => a.price - b.price).map(({name,price,code,url})=>({name,price,code,url,groups:skuByCode(code)?.groups ?? null,model:skuByCode(code)?.modelName ?? ""}))} />
      <BudgetSelection />
      <InvestmentGaps />
      <p><a href="/guide/ekonomika-kofejni/#business-economics">Рассчитать себестоимость чашки и окупаемость кофемашины по выбранной цене</a></p>
      <h2 id="price-models">Все модели и исполнения</h2>
      <div className="table-scroll">
        <table className="data prices-table">
          <thead><tr><th>Модель</th><th>Конфигурации</th><th>Цена и наличие</th><th></th></tr></thead>
          <tbody>{models.map(model => {
            const first = skusOfModel(model.slug).filter(s=>s.rrp>0).sort(compareEditorialSkus)[0];
            return (
            <tr key={model.slug}>
              <td><b><a href={modelPath(model)}>{model.name}</a></b><small className="prices-mobile-config">Конфигураций: {model.skuCount}</small></td>
              <td>{model.skuCount}</td>
              <td><ModelCommercialSummary slug={model.slug} />
                {first && <><small className="quote-reference">Код для КП · {first.code} · {first.groups} гр. · {first.free > 0 ? "со склада" : "под заказ"}</small>
                <RequestLink origin="budget" className="btn price-quote" model={model.name}
                  task={`Прошу КП на Sanremo ${model.name}. Рассматриваю ${first.groups} гр., код ${first.code}${first.vendorCode ? " (" + first.vendorCode + ")" : ""}. Цена на сайте ${first.rrp.toLocaleString("ru-RU")} ₽. Прошу подтвердить срок поставки и стоимость доставки.`}>Запросить КП</RequestLink></>}</td>
              <td><a href={modelPath(model)}>Карточка модели</a></td>
            </tr>
          );})}</tbody>
        </table>
      </div>
      <DeliveryQuote items={shopProducts().map(({code,name,free,price}) => ({code,name,free,price}))} />
    </section></main><Footer /></>;
}
