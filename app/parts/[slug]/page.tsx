import drawingIndex from "@/data/part-drawing-pages.json";
import { compareParts } from "../compare";
import styles from "./Route.module.css";
import { selection } from "../selection";
import { documentsForModel, fileSizeMb } from "@/lib/documents";
import { quickCounts } from "../quickCounts";
import { notFound } from "next/navigation";
import { Header, Footer } from "@/app/components/Chrome";
import { Crumbs } from "@/app/components/Bits";
import { modelPath, models } from "@/lib/catalog";
import { pageMetadata } from "@/lib/page-metadata";
import { sections, byType, byModel, partPath } from "../sections";
import PartsClient from "../PartsClient";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return sections.map(({slug}) => ({slug})); }
async function lookup({params}: Props) {
  const {slug} = await params;
  const section = sections.find(item => item.slug === slug);
  if (!section) notFound();
  const heading = section.model ? `Запчасти для Sanremo ${section.name}` : `${section.name} для кофемашин Sanremo`;
  return { ...section, heading };
}
export async function generateMetadata(props: Props) {
  const {slug, heading, intro, model, items} = await lookup(props);
  const path = partPath(slug);
  const example = selection(slug, items);
  const description = model && example
    ? `${heading}. ${example.label} (арт. ${example.article}) и другие детали. Цены, наличие, взрыв-схемы и подбор по серийному номеру.`
    : model
    ? `${heading}. В каталоге ${items.length} поз. Сверьте артикул по взрыв-схеме, проверьте цену и наличие, запросите совместимость по серийному номеру.`
    : heading + ". " + intro;
  return pageMetadata(path, { title: heading + " — цены и наличие", description });
}
export default async function Page(props: Props) {
  const {slug, model, name, intro, items, heading} = await lookup(props);
  const example = selection(slug, items);
  const alternatives = model && ["d8","zoe","f18"].includes(slug.split("-")[0])
    ? byModel.filter(item => item.slug !== slug && item.slug.split("-")[0] === slug.split("-")[0])
    : [];
  const drawings = model ? documentsForModel(model.slug).filter(doc => doc.type === "Взрыв-схема") : [];
  // Only surface exact references inside the already selected model.
  // Never use a matching number to infer compatibility or an alternate SKU.
  const pageLinks: Record<string, { href: string; page: number }> = {};
  for (const doc of drawings) {
    const pages: Record<string, number | undefined> | undefined = drawingIndex.find(entry => entry.id === doc.id)?.pages;
    if (!pages) continue;
    for (const row of items) {
      const page = row.article && pages[row.article];
      if (page && !pageLinks[row.code]) pageLinks[row.code] = { href: doc.href, page };
    }
  }
  const nodes = Array.from(new Set(items.map(row => row.node)), node => ({node, count: items.filter(row => row.node === node).length}));
  const compatible = models.filter(m => items.some(row => row.modelSlugs.includes(m.slug)));
  // Count actual intersections. One article may belong to several machines.
  const related = (model ? byType : byModel).flatMap(section => {
    const count = section.items.filter(row => items.includes(row)).length;
    if (!count) return [];
    const target = model ? section.slug : slug;
    const machine = model?.slug ?? section.slug;
    return [{ ...section, count, target, machine }];
  });
  // Cross-link only rows actually published in both static catalogues.
  const nodePaths = Object.fromEntries((model ? related : byType).flatMap(section =>
    section.items.filter(row => items.includes(row)).map(row =>
      [row.code, { name: section.name, href: model ? partPath(section.slug) : "" }])
  ));
  const machinePaths = model ? undefined : Object.fromEntries(byModel.map(section => [section.name, partPath(section.slug)]));
  return <>
    <Header active="/service" />
    <Crumbs items={[{href:"/",label:"Главная"},{href:"/parts/",label:"Запчасти"},{label:name}]} />
    <main>
      <section className="wrap section-tight">
        <h1>{heading}</h1>
        <p className="lead">{model && example ? example.tip : intro}</p>
        <nav className="solution-actions" aria-label="Подбор и обслуживание">
          <a className="btn" href="/parts/">Все запчасти</a>
          {model && <a className="btn" href={modelPath(model)}>О модели {name}</a>}
          <a className="btn" href={model ? `/documents/?model=${model.slug}` : "/documents/"}>Инструкции и схемы</a>
          <a className="btn" href={model ? `/service/?model=${model.slug}#request` : "/service/#request"}>Запросить ремонт</a>
        </nav>
        {related.length > 0 && <details className={styles.shortcuts}>
          <summary>{model ? `Выбрать узел Sanremo ${name}` : "Показать детали для моей модели"}</summary>
          <nav aria-label={model ? "Узлы модели" : "Детали по моделям"}>
            {related.map(item => <form key={item.slug} action={partPath(item.target)+"#all-parts"} method="get">
              <input type="hidden" name="model" value={item.machine} />
              <button type="submit" data-intersection={item.count}>
              {item.name}<span aria-label={`Позиций: ${item.count}`}>{item.count}</span>
              </button>
            </form>)}
          </nav>
        </details>}
        {drawings.length > 0 && <details className="part-drawings">
          <summary>Сверить артикул по схеме Sanremo {name}</summary>
          <p>Проверьте исполнение и год выпуска на табличке машины. Найдите узел на рисунке, затем по номеру позиции найдите артикул в таблице и введите его в поиск. Если схема отличается, укажите серийный номер в заявке.</p>
          {drawings.map(doc => <div className={styles.drawing} key={doc.id}>
            <a href={doc.href} target="_blank" rel="noopener noreferrer">{doc.name} · PDF, {fileSizeMb(doc.bytes)}</a>
            <form action="/parts/" method="get">
              <input type="hidden" name="model" value={slug} />
              <input type="hidden" name="drawing" value={doc.id} />
              <button className="btn btn-sm" type="submit" aria-label={`Подобрать деталь по схеме ${doc.name}`}>Подобрать по схеме</button>
            </form>
          </div>)}
        </details>}
        {alternatives.length > 0 && <p className="small" style={{marginBlock:16}}>
          {slug.startsWith("zoe") ? "Уточните версию Zoe на шильдике. У других исполнений отличаются панели управления и комплектация."
            : slug.startsWith("d8") ? "Для замены клавиатуры проверьте обозначение PRO на табличке машины. Если указана другая версия, откройте её каталог."
            : "Перед подбором деталей бойлера сверьте обозначение SB или MB. Для другой версии откройте отдельный каталог."}
          {" "}{alternatives.map((item, index) => <span key={item.slug}>
            {index ? " · " : ""}<a href={partPath(item.slug)}>Запчасти {item.name}</a>
          </span>)}
        </p>}
        {Object.keys(pageLinks).length > 0 && <p className="small">Ссылка «Схема» рядом с артикулом открывает страницу PDF с этим номером. Перед заказом сверьте год выпуска и исполнение машины.</p>}
        <PartsClient pageLinks={pageLinks} nodePaths={nodePaths} machinePaths={machinePaths} comparison={compareParts(slug, items)} example={example} parts={items} initialFilters={quickCounts(items)} nodes={nodes} models={compatible.map(({slug,name})=>({slug,name}))} sectionName={heading} fixedModel={model?.slug} />
      </section>
      {related.length > 0 && <section className="wrap section-tight">
        <h2>{model ? "Разделы каталога запчастей" : "Каталоги по моделям"}</h2>
        <nav className="solution-actions">{related.map(item => <a className="btn" key={item.slug} href={partPath(item.slug)}>{item.name}</a>)}</nav>
      </section>}
    </main>
    <Footer />
  </>;
}
