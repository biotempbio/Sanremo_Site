import { partNodes, modelPartsPath } from "../parts/sections";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { DocumentLibrary } from "./DocumentLibrary";
import { models } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata("/documents/", {
  title: "Документы Sanremo — инструкции, схемы и декларации",
  description: "Документы Sanremo в России: инструкции, схемы, каталоги запчастей и декларации по моделям. Выберите модель и тип документа, скачайте PDF прямо с сайта.",
});

export default function DocumentsPage() {
  const options = models.map((model) => ({ slug: model.slug, name: model.name, family: model.family, partsHref: modelPartsPath(model.slug), nodes: partNodes(model.slug) }));
  return <><Header /><Crumbs items={[{ href: "/", label: "Главная" }, { label: "Документы" }]} /><main>
    <section className="section wrap"><div className="sec-head"><div><p className="eyebrow">Техническая библиотека</p><h1>Документы Sanremo</h1></div><p className="lead">Выберите модель и тип файла. В инструкциях и взрыв-схемах можно перейти к нужному разделу. Если просмотрщик открыл обложку, введите указанный номер страницы PDF.</p></div>
      <section className="section-tight" aria-labelledby="core-documents"><h2 id="core-documents">Инструкции для Zoe Competition, D8, D8 PRO и Café Racer</h2><div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Модель</th><th>Инструкция и подготовка стойки</th><th>Запчасти</th></tr></thead><tbody>
        <tr><td data-label="Модель"><a href="/products/zoe/zoe-competition/">Zoe Competition</a></td><td data-label="Документ"><a href="/documents/brochures/zoe-stainless-en.pdf">Брошюра ZRC414, AISI 316L</a> · <a href="/documents/zoe-competition/81003016-zoe-ru.pdf">Инструкция предыдущего исполнения</a></td><td data-label="Запчасти"><a href="/documents/zoe-competition/83003000a-zoe-competition-ricambi-12-2021.pdf">Каталог 2021</a></td></tr>
        <tr><td data-label="Модель"><a href="/products/d8/d8/">D8</a></td><td data-label="Документ"><a href="/documents/d8/81017010-en-ru-r0.pdf">Инструкция D8 (RU/EN)</a></td><td data-label="Запчасти"><a href="/documents/d8/83011300-esplosi-d8.pdf">Каталог деталей</a></td></tr>
        <tr><td data-label="Модель"><a href="/products/d8/d8-pro/">D8 PRO</a></td><td data-label="Документ"><a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf">Инструкция D8 PRO (EN/RU)</a></td><td data-label="Запчасти"><a href="/documents/d8-pro/shema-d8-d8-pro-2025.pdf">Схема 2025</a></td></tr>
        <tr><td data-label="Модель"><a href="/products/cafe-racer/cafe-racer/">Café Racer</a></td><td data-label="Документ"><a href="/documents/cafe-racer/instruktsiya-cafe-racer.pdf">Инструкция Café Racer</a></td><td data-label="Запчасти"><a href="/documents/cafe-racer/shema-cr-2025.pdf">Схема 2025</a></td></tr>
      </tbody></table></div><p>Перед монтажом и заказом детали сверяйте артикул, серийный номер и редакцию документа.</p></section>
      <DocumentLibrary models={options} nodes={partNodes()} />
    </section>
  </main><Footer /></>;
}
