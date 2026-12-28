"use client";

import { QuoteDownload } from "@/app/components/QuoteDownload";
import { OfferLink } from "./OfferLink";
import { useEffect, useState } from "react";
import type { ShopProduct } from "@/lib/shop-catalog";
import { formatPrice } from "@/lib/format";
import { stockChoice } from "./ProductPurchaseChoice.mjs";
import { AddToCart } from "./CartControls";

type Props = {
  stamp: React.ReactNode;
  code?: string;
  price: string;
  status: string;
  article?: string;
  request: "#product-request" | "#xone-request";
};

function AvailableChoice({ code }: { code: string }) {
  const [items, setItems] = useState<ShopProduct[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/shop/catalog.json", { signal: controller.signal, cache: "no-cache" })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (Array.isArray(data?.products)) setItems(data.products); })
      .catch(() => { /* Keep the direct link to the filtered catalogue. */ });
    return () => controller.abort();
  }, []);
  const item = stockChoice(items, code);
  return <div className="small" style={{ marginTop: 12, borderTop: "1px solid var(--line)", paddingTop: 8 }}>
    {item && <div>В наличии для сравнения</div>}
    <a className="product-question" href={item?.url ?? "/products/?stock=1"}>
      {item ? item.name + " · " + formatPrice(item.price) : "Посмотреть оборудование в наличии"} →
    </a>
  </div>;
}

export function ProductPurchase({ stamp, code, price, status, article, request }: Props) {
  return <div className="product-purchase">
    <div className="product-offer" aria-live="polite" aria-atomic="true">
      <strong>{price}</strong>
      <span>{status}</span>
      {article && <small>Артикул {article}</small>}
    </div>
    {stamp}
    <div className="product-options">
      {code ? <AddToCart key={code} code={code} /> : <a className="btn btn-solid" href={request}>Узнать цену</a>}
      <a className="btn" href={code ? `/dealers/?sku=${encodeURIComponent(code)}#partners` : "/dealers/"} data-analytics-action="dealer-buy">Где купить</a>
      {code && <a className="product-question" href={request}>{request === "#product-request" ? "Запросить цену с доставкой" : "Уточнить наличие"} →</a>}
    </div>
    {code && <QuoteDownload items={[{code, quantity: 1}]} source="product" />}
    {code && <OfferLink key={code} code={code} />}
    {code && status === "Под заказ" && <AvailableChoice code={code} />}
  </div>;
}
