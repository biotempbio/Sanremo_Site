import { verifiedCoreDimensions } from "@/lib/comparison-specifications";
import { Stock } from "./Bits";
import { kw, money, type Sku } from "@/lib/catalog";
import { cafeRacerLeadCode, compareEditorialSkus } from "@/lib/editorial-offers";
import { skuProductPath } from "@/lib/product-search";

export function stockedTwoGroup(skus: Sku[]) {
  return skus
    .filter(sku => sku.groups === 2 && sku.free > 0 && sku.rrp > 0)
    .sort((a, b) => Number(b.code === cafeRacerLeadCode) -
      Number(a.code === cafeRacerLeadCode) || compareEditorialSkus(a, b));
}

export function StockedTwoGroup({ offers, title }: { offers: Sku[]; title: string }) {
  if (!offers.length) return null;
  return (
    <section className="wrap section-tight" id="stocked-two-group" style={{ scrollMarginTop: 120 }}>
      <h2>{title}</h2>
      <p>Выберите артикул и уточните срок отгрузки для вашего города.</p>
      <div className="table-scroll solution-table-scroll">
        <table className="data solution-table" aria-label={title}>
          <thead>
            <tr><th scope="col">Исполнение</th><th scope="col">Ш×Г, мм</th><th scope="col">Питание</th><th scope="col">Цена и наличие</th></tr>
          </thead>
          <tbody>
            {offers.map(sku => {
              const dimensions = verifiedCoreDimensions(sku.model, sku.groups, sku.groupHeight);
              const finish = [...new Set([sku.color, sku.edition].filter(value => value && value !== "Base"))].join(" · ");
              return (
                <tr key={sku.code} data-stocked-sku={sku.code}>
                  <td data-label="Исполнение">
                    <a href={skuProductPath(sku)}>{sku.modelName}{finish ? ` · ${finish}` : ""}</a><br />
                    <small>{sku.vendorCode || sku.code}</small>
                  </td>
                  <td data-label="Ш×Г, мм">{dimensions ? `${dimensions.w} × ${dimensions.d}` : "Уточнить"}</td>
                  <td data-label="Питание">{[sku.voltage && sku.voltage + " В", sku.power ? kw(sku.power) + " кВт" : ""].filter(Boolean).join(" · ") || "Уточнить"}</td>
                  <td data-label="Цена и наличие"><b>{money(sku.rrp)}</b><br /><Stock status={sku.availability} free={sku.free} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
