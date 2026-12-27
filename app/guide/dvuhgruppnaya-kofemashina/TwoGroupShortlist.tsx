import { editorialOffer } from "@/lib/editorial-offers";
import { money } from "@/lib/catalog";
import styles from "./TwoGroupShortlist.module.css";

const scenarios = [
  ["zoe-competition", "Один основной бленд и молочное меню"],
  ["d8", "Общая температура групп с регулировкой PID"],
  ["d8-pro", "Два сорта с разной температурой одновременно"],
  ["cafe-racer", "Раздельные бойлеры для эспрессо и пара"],
] as const;

export function TwoGroupShortlist() {
  const available = scenarios.flatMap(([slug, task]) => {
    const offer = editorialOffer(slug, 2);
    return offer && offer.sku.free > 0 ? [{ task, offer }] : [];
  });
  if (!available.length) return <p><a href="#two-group-prices">Сравнить исполнения под заказ</a></p>;
  return <div id="two-group-shortlist" className={styles.list}>
    <strong>Две группы · в наличии</strong>
    {available.map(({ task, offer: { model, sku, href } }) =>
      <a key={sku.code} href={href}>
        <span>{task}</span>
        <strong>{model.name} · {money(sku.rrp)}</strong>
      </a>
    )}
  </div>;
}
