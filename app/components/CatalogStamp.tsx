import { PRICE_DATE_ISO, STOCK_DATE_ISO, bioCatalogActive } from "@/lib/catalog";
import { jsonLd } from "@/lib/seo";

// The static fallback in catalog.ts is not evidence of a real refresh.
function date(iso: string) {
  return <time dateTime={iso}>{iso.split("-").reverse().join(".")}</time>;
}

export function CatalogStamp({ url, name }: { url: string; name: string }) {
  if (!bioCatalogActive) return null;
  const modified = PRICE_DATE_ISO > STOCK_DATE_ISO ? PRICE_DATE_ISO : STOCK_DATE_ISO;
  const page = {
    "@context": "https://schema.org", "@type": "WebPage", "@id": url + "#webpage",
    url, name, dateModified: modified, mainEntity: { "@id": url + "#product-group" },
  };
  return <>
    <small className="catalog-stamp">
      {PRICE_DATE_ISO === STOCK_DATE_ISO
        ? <>Цена и наличие обновлены {date(modified)}</>
        : <><span>Цена обновлена {date(PRICE_DATE_ISO)}</span> <span>Наличие обновлено {date(STOCK_DATE_ISO)}</span></>}
    </small>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(page) }} />
  </>;
}
