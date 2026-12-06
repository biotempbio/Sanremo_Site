import type { Sku } from "./catalog";

type CommercialSku = Pick<Sku, "rrp" | "free" | "availability">;

function minPrice(rows: readonly CommercialSku[]) {
  const prices = rows.map(({ rrp }) => rrp).filter((price) => Number.isFinite(price) && price > 0);
  return prices.length ? Math.min(...prices) : null;
}

export function modelCommercialSummary(rows: readonly CommercialSku[]) {
  const stock = rows.filter(({ free }) => free > 0);
  const order = rows.filter(({ free, availability }) => free <= 0 && availability === "on_order");
  return {
    stock: stock.length ? {
      priceFrom: minPrice(stock),
      units: stock.reduce((total, { free }) => total + free, 0),
    } : null,
    order: order.length ? { priceFrom: minPrice(order) } : null,
  };
}
