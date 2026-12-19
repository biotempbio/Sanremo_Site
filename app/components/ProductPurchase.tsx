import { AddToCart } from "./CartControls";

type Props = {
  code?: string;
  price: string;
  status: string;
  article?: string;
  request: "#product-request" | "#xone-request";
};

export function ProductPurchase({ code, price, status, article, request }: Props) {
  return <div className="product-purchase">
    <div className="product-offer" aria-live="polite" aria-atomic="true">
      <strong>{price}</strong>
      <span>{status}</span>
      {article && <small>Артикул {article}</small>}
    </div>
    <div className="product-options">
      {code ? <AddToCart key={code} code={code} /> : <a className="btn btn-solid" href={request}>Узнать цену</a>}
      <a className="btn" href={code ? `/dealers/?sku=${encodeURIComponent(code)}#partners` : "/dealers/"} data-analytics-action="dealer-buy">Где купить</a>
      {code && <a className="product-question" href={request}>Уточнить наличие →</a>}
    </div>
  </div>;
}
