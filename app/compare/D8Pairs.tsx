import { skusOfModel, money, type Sku } from "@/lib/catalog";
import { d8Pairs } from "@/lib/d8-pairs.mjs";
import css from "./D8Pairs.module.css";

function Offer({sku}: {sku: Sku}) {
  return <a className={css.offer} href={`/products/d8/${sku.model}/?sku=${encodeURIComponent(sku.code)}&groups=${sku.groups}`}>
    <span><b>{sku.model === "d8" ? "D8" : "D8 PRO"}</b> <small>{sku.vendorCode}</small></span>
    <strong>{money(sku.rrp)}</strong>
  </a>;
}

export default function D8Pairs() {
  const pairs = d8Pairs([...skusOfModel("d8"), ...skusOfModel("d8-pro")]);
  return <section className={css.pairs} id="d8-price-gap" aria-labelledby="d8-difference">
    <h2 id="d8-difference">Когда стоит выбрать D8 PRO вместо D8?</h2>
    <p>Если для обоих сортов подходит одна температура, выбирайте D8. Помол и дозу можно менять для каждого зерна. Если одну чашку нужно готовить при 92 °C, а вторую одновременно при 94 °C, у D8 PRO температуру задают отдельно для каждой группы. У обеих машин один бойлер.</p>
    {pairs.length > 0 ? <div className={css.grid}>{pairs.map(({groups,base,pro,common,delta}) =>
      <article key={groups}>
        <h3>{groups} группы · {base.color}</h3>
        <p>Общее питание {common.join("/")} В · {String(base.power).replace(".",",")} кВт · {base.groupHeight.toLowerCase()} группа</p>
        <Offer sku={base}/><Offer sku={pro}/>
        <p className={css.result}>{delta === 0 ? "Цена одинаковая" : <>D8 PRO {delta > 0 ? "дороже" : "дешевле"} на {money(Math.abs(delta))}</>}</p>
      </article>
    )}</div> : <p>Сейчас на складе нет пары с одинаковыми цветом, высотой групп, мощностью и подходящим для обеих машин питанием.</p>}
    <a className={css.more} href="/products/d8/d8-pro/#recipe-settings">Проверить два рецепта на D8 PRO →</a>
  </section>;
}
