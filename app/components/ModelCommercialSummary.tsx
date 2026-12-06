import { skusOfModel } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { modelCommercialSummary } from "@/lib/model-commercial-summary";

function priceLabel(price: number | null) {
  return price === null ? "цена по запросу" : `от ${formatPrice(price)}`;
}

export function ModelCommercialSummary({ slug }: { slug: string }) {
  const { stock, order } = modelCommercialSummary(skusOfModel(slug));
  return (
    <span className="model-commercial-summary">
      {stock && <span><b>Со склада:</b> {priceLabel(stock.priceFrom)}{stock.units >= 3 && ` · всего ${stock.units} шт.`}</span>}
      {order && <span><b>Под заказ:</b> {priceLabel(order.priceFrom)}</span>}
      {!stock && !order && <span>Уточняйте цену и наличие</span>}
    </span>
  );
}
