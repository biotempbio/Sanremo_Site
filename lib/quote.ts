import type { ShopProduct } from "./shop-catalog";

export type QuoteItem = { code: string; quantity: number; expectedPrice?: number };
export type QuoteSource = "leasing" | "cart" | "product" | "station" | "shared" | "prices" | "chooser" | "compare";
export type QuoteCatalog = { currency: string; priceDate: string; stockDate: string; products: (ShopProduct & { specs?: string; comparison?: ReturnType<typeof import("./comparison-quote").comparisonFacts> })[] };

export function resolveQuote(items: QuoteItem[], catalog: QuoteCatalog) {
  if (catalog.currency !== "RUB" || !items.length || items.length > 20 ||
      new Set(items.map(i => i.code)).size !== items.length) throw Error("selection");
  const rows = items.map(({ code, quantity, expectedPrice }) => {
    const p = catalog.products.find(v => v.code === code);
    if (!p || (expectedPrice !== undefined && expectedPrice !== p.price) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999 ||
        !Number.isFinite(p.price) || p.price <= 0 || !/^\/products\//.test(p.url) ||
        new URL(p.url, "https://sanremomachines.ru").searchParams.get("sku") !== code) throw Error("item");
    return { ...p, quantity, sum: Math.round(p.price * 100) * quantity / 100 };
  });
  const total = rows.reduce((acc, p) => acc + Math.round(p.sum * 100), 0) / 100;
  return { rows, total };
}
