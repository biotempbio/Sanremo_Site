import { verifiedCoreDimensions } from "@/lib/comparison-specifications";
import { Stock } from "./Bits";
import { kw, money } from "@/lib/catalog";
import { editorialOffer } from "@/lib/editorial-offers";
import { executionModelName } from "@/lib/product-execution.mjs";

export function GroupOffers({ slug, name, groups }: { slug: string; name: string; groups: number[] }) {
  const offers = groups.flatMap(count => {
    const offer = editorialOffer(slug, count);
    if (!offer) return [];
    const dimensions = slug === "d8" || slug === "d8-pro"
      ? verifiedCoreDimensions(slug, count, offer.sku.groupHeight)
      : offer.sku.sizeNet;
    return [{ ...offer, dimensions }];
  });
  if (!offers.length) return null;
  return <section className="wrap section-tight" id="group-offers" style={{ scrollMarginTop: 120 }}>
    <h2>{name} по числу групп</h2>
    <p>Для каждого числа групп выбран вариант со склада, если он доступен. По ссылке откроется указанное исполнение.</p>
    <div className="table-scroll solution-table-scroll">
      <table className="data solution-table" aria-label={name + " по числу групп"}>
        <thead><tr><th>Исполнение</th><th>Ш×Г, мм</th><th>Питание</th><th>Цена и наличие</th></tr></thead>
        <tbody>{offers.map(({ sku, href, dimensions }) => <tr key={sku.code}>
          <td data-label="Исполнение"><a href={href}>{executionModelName(slug, name, sku.groups)} · {sku.groups} гр.</a><br />
            <small>{sku.color} · {sku.vendorCode || sku.code}</small></td>
          <td data-label="Ш×Г, мм">{dimensions ? `${dimensions.w} × ${dimensions.d}` : "Уточнить"}</td>
          <td data-label="Питание">{[sku.voltage && sku.voltage + " В", sku.power ? kw(sku.power) + " кВт" : ""].filter(Boolean).join(" · ") || "Уточнить"}</td>
          <td data-label="Цена и наличие"><b>{money(sku.rrp)}</b><br /><Stock status={sku.availability} free={sku.free} /></td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}
