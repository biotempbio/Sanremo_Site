import { comparisonFacts } from "@/lib/comparison-quote";
import { shopProducts } from '@/lib/shop-catalog';
import { skuByCode, kw, PRICE_DATE_ISO, STOCK_DATE_ISO } from '@/lib/catalog';
export const dynamic='force-static';
export function GET(){return Response.json({currency:'RUB',priceDate:PRICE_DATE_ISO,stockDate:STOCK_DATE_ISO,products: shopProducts().map(product => {
  const sku = skuByCode(product.code);
  const specs = product.url.startsWith("/products/x-one/") ? "Взвешивание до помола · Три сорта зерна" : sku && [sku.voltage && sku.voltage + " В", sku.power && kw(sku.power) + " кВт"].filter(Boolean).join(" · ");
  return { ...product, specs, comparison: sku ? comparisonFacts(sku) : undefined };
})});}
