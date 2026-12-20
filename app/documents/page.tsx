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
      <DocumentLibrary models={options} nodes={partNodes()} />
    </section>
  </main><Footer /></>;
}
