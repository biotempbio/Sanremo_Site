import { PRICE_DATE_ISO, STOCK_DATE_ISO, bioCatalogActive, skuDates } from "@/lib/catalog";
import { jsonLd } from "@/lib/seo";

// The static fallback in catalog.ts is not evidence of a real refresh.
function date(iso: string) {
  return <time dateTime={iso}>{iso.split("-").reverse().join(".")}</time>;
}

type Dates = { price: string; stock: string };

export function Observation({ dates }: { dates: Dates | null }) {
  if (!dates || !bioCatalogActive) return null;
  const { price, stock } = dates;
  return <small className="catalog-stamp">
    {price === stock
      ? <>Цена и наличие обновлены {date(price)}</>
      : <><span>Цена обновлена {date(price)}</span> <span>Наличие обновлено {date(stock)}</span></>}
  </small>;
}

export function skuObservation(code: string) {
  return <Observation dates={skuDates(code)} />;
}

export function CatalogStamp({ url, name, codes }: { url: string; name: string; codes?: string[] }) {
  if (!bioCatalogActive) return null;
  const fallback = { price: PRICE_DATE_ISO, stock: STOCK_DATE_ISO };
  const observations = codes ? codes.map(skuDates) : [fallback];
  const modified = observations.flatMap(d => d ? [d.price, d.stock] : []).sort().at(-1);
  if (!modified) return null;
  const page = {
    "@context": "https://schema.org", "@type": "WebPage", "@id": url + "#webpage",
    url, name, dateModified: modified, mainEntity: { "@id": url + "#product-group" },
  };
  return <>
    {!codes && <Observation dates={fallback} />}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(page) }} />
  </>;
}
