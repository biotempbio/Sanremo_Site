import { money } from "@/lib/catalog";
import type { editorialOffer } from "@/lib/editorial-offers";
import styles from "./BudgetTiers.module.css";
import s from "@/app/components/BarDecisions.module.css";

type Offer = NonNullable<ReturnType<typeof editorialOffer>>;

const limits = [500_000, 700_000, 1_000_000, 1_200_000, 1_500_000];

const useCases: Record<string, string> = {
  "zoe-competition": "Один основной бленд, эспрессо и молочные напитки.",
  d8: "Бариста задаёт общую температуру для обеих групп.",
  "d8-pro": "Два сорта можно готовить одновременно при разной температуре.",
  "f18-mb": "Молочное меню с раздельным нагревом воды для кофе и пара.",
  "cafe-racer": "Для открытого бара, где гости видят работу бариста.",
};

export function BudgetTiers({ offers }: { offers: Offer[] }) {
  // editorialOffer selects the least expensive stocked SKU per model.
  const available = offers.filter(({ sku }) => sku.groups === 2 && sku.free > 0 && sku.rrp > 0)
    .sort((a, b) => a.sku.rrp - b.sku.rrp);
  return <section id="price-steps" className={`wrap ${s.block}`}>
    <h2>Какую двухгрупповую кофемашину купить в пределах бюджета?</h2>
    <p>В каждой строке показано, какие модели добавляются при увеличении бюджета. Для каждой выбрано самое доступное исполнение на две группы в наличии.</p>
    <div className={`solution-table-scroll ${styles.limit}`} id="budget-2gr">
      <table className="data solution-table">
        <thead><tr><th>Бюджет</th><th>Исполнение в наличии и остаток бюджета после покупки</th></tr></thead>
        <tbody>
          {limits.map((limit, index) => {
            const previous = limits[index - 1] ?? 0;
            const additions = available.filter(({ sku }) => sku.rrp > previous && sku.rrp <= limit);
            return <tr key={limit}>
              <td data-label="Бюджет" data-budget-limit={limit}>До {money(limit)}</td>
              <td data-label="Выбор">
                {additions.length ? additions.map(({ model, sku, href }) =>
                  <article key={sku.code} className={styles.offer} data-budget-sku={sku.code}>
                    <span>
                      <a href={href}>{model.name} · {sku.color || sku.code}</a>
                      {useCases[model.slug] && <><br />{useCases[model.slug]}</>}
                    </span>
                    <span className={styles.amount}>
                      <strong>{money(sku.rrp)}</strong><br />
                      Останется на оснащение {money(limit - sku.rrp)}
                    </span>
                  </article>) : available.some(({ sku }) => sku.rrp <= previous)
                    ? "Подходят модели из предыдущих строк."
                    : "В этом бюджете пока нет двухгрупповых моделей в наличии."}
              </td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    <p>Если в бюджет входят кофемолка, фильтр для воды и монтаж, <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">рассчитайте смету всей стойки</a>.</p>
    <h3>Проверка за одну пробную смену</h3>
    <ol>
      <li>По чекам найдите самые загруженные 15 минут и посчитайте долю молочных напитков.</li>
      <li>Повторите заказы в той же последовательности. Отдельно запишите, сколько времени бариста ждал кофемолку, свободную группу и пар.</li>
      <li>Если задержки возникают при помоле, сначала проверьте кофемолку. Если заказы готовы вовремя, сверьте размеры машины с планом стойки.</li>
    </ol>
    <div className={s.links}>
      <a href="/prices/">Все цены и исполнения</a>
      <a href="/choose/#counter-fit">Проверить место на стойке</a>
      <a href="/guide/ekonomika-kofejni/#launch-format">Рассчитать открытие</a>
    </div>
  </section>;
}
