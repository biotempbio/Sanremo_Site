import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import PartsClient, { PartRow } from "./PartsClient";
import { parts, models, skuByCode } from "@/lib/catalog";
import { capriParts } from "@/lib/capri-parts";
import { plainArticle } from "@/lib/format";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";

export const metadata: Metadata = pageMetadata("/parts/", {
  title: "Запчасти Sanremo — каталог ЗИП с совместимостью и наличием",
  description:
    "Запчасти Sanremo в России: поиск по артикулу, названию и модели, совместимость, цена и наличие. Запрос нужной детали через BIO.",
});

export default function PartsPage() {
  const capriCodes = new Set(capriParts.map((part) => part.code));
  const existingCodes = new Set(parts.map((part) => part.code));
  const allParts = [...parts, ...capriParts.filter((part) => !existingCodes.has(part.code))];
  const rows: PartRow[] = allParts.map((p) => {
    const linked = p.fits.map((c) => skuByCode(c)).filter(Boolean);
    const names = [...new Set([...linked.map((s) => s!.modelName), ...(capriCodes.has(p.code) ? ["Capri"] : [])])];
    const slugs = [...new Set(linked.map((s) => s!.model))];
    return {
      code: p.code,
      article: plainArticle(p.article),
      name: p.name,
      node: p.node,
      rrp: p.rrp,
      stock: p.stock,
      availability: p.availability,
      models: names,
      modelSlugs: slugs,
    };
  });

  const counts = new Map<string, number>();
  for (const part of rows) counts.set(part.node, (counts.get(part.node) ?? 0) + 1);

  return (
    <>
      <Header active="/service" />
      <Crumbs items={[{ href: "/", label: "Главная" }, { href: "/service/", label: "Сервис" }, { label: "Запчасти" }]} />
      <main>
        <section className="wrap" style={{ paddingBottom: 26 }}>
          <div className="sec-head">
            <div>
              <p className="eyebrow">Каталог ЗИП · {rows.length} артикулов</p>
              <h1>Запчасти для кофемашин Sanremo</h1>
            </div>
            <div>
              <p className="lead" style={{ marginBottom: 12 }}>
                Найдите деталь по артикулу, названию или модели. Номер детали можно уточнить в <a href="/documents/">схемах и каталогах запчастей</a>.
              </p>
            </div>
          </div>
        </section>

        
        <section className="wrap section-tight">
          <p className="small">Ищете запчасти для архивной Capri? <a href="/products/capri/">Откройте страницу Capri</a> или укажите модель и серийный номер в запросе.</p>
          <PartsClient
            parts={rows}
            nodes={Array.from(counts, ([node, count]) => ({ node, count }))}
            models={models.map((m) => ({
              slug: m.slug,
              name: m.name,
            }))}
          />
        </section>

        <section className="section bg-gray">
          <div className="wrap">
            <div className="grid g3">
              <div>
                <p className="eyebrow">Как получить</p>
                <h3>Через дилера или напрямую</h3>
                <p className="small">
                  Выберите <a href="/dealers/">дилера в своём городе</a> или нажмите «Запросить» рядом с деталью. Укажите город, чтобы согласовать доставку.
                </p>
              </div>
              <div>
                <p className="eyebrow">Совместимость</p>
                <h3>Схемы и серийные диапазоны</h3>
                <p className="small">
                  Навигация «модель → узел → деталь» и взрыв-схемы из эксплуатационной документации.
                  Совместимость проверяется по модели, исполнению и серийному диапазону.
                </p>
              </div>
              <div>
                <p className="eyebrow">Не нашли деталь</p>
                <h3>Подберём по серийному номеру</h3>
                <p className="small">
                  Укажите модель, серийный номер и город, опишите нужный узел. Специалист поможет подобрать деталь.
                </p>
                <a className="btn btn-sm" href="/service/#request" style={{ marginTop: 8 }}>Сервисное обращение</a>
              </div>
            </div>
          </div>
        </section>
      <nav className="wrap section-tight solution-actions" aria-label="Уход и замена оборудования">
        <a className="btn" href="/guide/ezhednevnaya-chistka-sanremo-d8/">Ежедневная чистка D8</a>
        <a className="btn" href="/guide/novaya-ili-bu-kofemashina/#replacement">Ремонт или замена машины</a>
      </nav>
      <SeoUpgradeBlock path="/parts/" />
      </main>
      <Footer />
    </>
  );
}
