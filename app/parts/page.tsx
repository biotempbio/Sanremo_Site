import { quickCounts } from "./quickCounts";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import PartsClient from "./PartsClient";
import { models } from "@/lib/catalog";
import { rows, byModel, byType, partPath } from "./sections";

import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";

export const metadata: Metadata = pageMetadata("/parts/", {
  title: "Запчасти Sanremo — каталог ЗИП с совместимостью и наличием",
  description:
    "Запчасти Sanremo в России: поиск по артикулу, названию и модели, совместимость, цена и наличие. Запрос нужной детали через BIO.",
});

export default function PartsPage() {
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
              <p className="eyebrow">Каталог ЗИП · {rows.length} позиций</p>
              <h1>Запчасти для кофемашин Sanremo</h1>
            </div>
            <div>
              <p className="lead" style={{ marginBottom: 12 }}>
                Чтобы найти запчасти для Sanremo Zoe, D8, F18 или Café Racer, выберите точную модель. Артикул можно сверить по <a href="/documents/">схеме машины</a>. Если номер неизвестен, опишите неисправность.
              </p>
            </div>
          </div>
        </section>

        
        <section className="wrap section-tight">
          <p className="small">Для архивной модели <a href="/products/capri/">Sanremo Capri</a> откройте <a href="/parts/?q=Capri">запчасти Capri</a>.</p>
          <nav className="part-directory" aria-label="Каталоги запчастей">
            {[byType, byModel].map((group,index) => <details key={index}>
              <summary>{index ? "По модели кофемашины" : "По типу детали"}</summary>
              <div>{group.map(item => <a key={item.slug} href={partPath(item.slug)}>{item.name} <span>{item.items.length}</span></a>)}</div>
            </details>)}
          </nav>
          <PartsClient
            parts={rows} initialFilters={quickCounts(rows)}
            nodes={Array.from(counts, ([node, count]) => ({ node, count }))}
            models={models.map((m) => ({
              slug: m.slug,
              name: m.name,
            }))}
          />
        </section>

        <section className="section bg-gray">
          <div className="wrap">
            <h2 style={{ marginBottom: 24 }}>Как заказать запчасти Sanremo</h2>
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
                  Для прокладки группы укажите маркировку и размер старой детали, для рожка — число носиков. Специалист сверит артикул с исполнением и серийным номером машины.
                </p>
              </div>
              <div>
                <p className="eyebrow">Не нашли деталь</p>
                <h3>Подберём по серийному номеру</h3>
                <p className="small">
                  Укажите модель, серийный номер и город, опишите нужный узел. Если причина неисправности неизвестна, <a href="/service/#diagnosis">выберите симптом</a>.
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
