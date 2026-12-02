import type { ReactNode } from "react";
import styles from "./CafeDecisionGuide.module.css";

export type CafeDecisionRow = {
  id: string;
  scenario: string;
  check: string;
  offers: {
    name: string;
    groups: number | null;
    color: string | null;
    href: string;
    price: string;
    stock: ReactNode;
  }[];
};

/** A short route from the counter's constraints to an actual catalogue variant. */
export function CafeDecisionGuide({ rows }: { rows: CafeDecisionRow[] }) {
  if (!rows.length) return null;
  return (
    <section className={`wrap section-tight solution-section ${styles.section}`} id="cafe-fit" aria-labelledby="cafe-fit-heading">
      <div className="solution-heading">
        <p className="eyebrow">Ваша стойка</p>
        <h2 id="cafe-fit-heading">С какой модели начать сравнение</h2>
      </div>
      <table className={styles.table}>
        <caption>Сначала определите задачу кофейни. Затем сопоставьте размеры, подключение и оснащение выбранного исполнения.</caption>
        <thead><tr><th scope="col">Задача</th><th scope="col">Что проверить</th><th scope="col">Исполнения для сравнения</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}>
          <th scope="row">{row.scenario}</th>
          <td data-label="Что проверить">{row.check}</td>
          <td data-label="С чего начать">{row.offers.map((offer) => <div className={styles.offer} key={offer.href}>
            <a href={offer.href}>Смотреть {offer.name}</a>
            <span className={styles.variant}>{[offer.groups ? `${offer.groups} группы` : null, offer.color].filter(Boolean).join(" · ")}</span>
            <span className={styles.price} data-cafe-price>{offer.price}</span>
            {offer.stock}
          </div>)}</td>
        </tr>)}</tbody>
      </table>
      <div className={styles.guides}>
        <p>Если сравниваете число рабочих мест, прочитайте <a href="/guide/dvuhgruppnaya-kofemashina/">как выбрать двухгруппную кофемашину</a>. Различия бойлеров и управления собраны в <a href="/compare/">сравнении линеек Sanremo</a>.</p>
        <p>Для ограниченной стойки проверьте также одногруппные исполнения: их выбирают под конкретное меню и нагрузку. В <a href="/choose/">подборе по задаче</a> можно учесть место, рецепты и подключение, затем обсудить выбор с <a href="/dealers/">дилером в своём городе</a>.</p>
      </div>
    </section>
  );
}
