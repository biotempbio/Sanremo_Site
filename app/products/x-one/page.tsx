import { sanremoBrandSchema } from "@/lib/seo";
import { rows } from "../../parts/sections";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../../components/Chrome";
import { Crumbs } from "../../components/Bits";
import { absoluteUrl, jsonLd } from "@/lib/seo";
import { X_ONE_META_DESCRIPTION, X_ONE_SEARCH_DESCRIPTION, xOneEntries, xOneVariants, xOneEntryColor, xOneProductPath, xOneProductImage } from "@/lib/x-one";
import { CatalogStamp } from "@/app/components/CatalogStamp";
import XOnePicker from "./XOnePicker";
import { SeoUpgradeBlock } from "../../components/SeoUpgrade";

export const metadata: Metadata = pageMetadata("/products/x-one/", {
  title: "Кофемолка Sanremo X-One (X1) — купить у официального дистрибьютора",
  description: X_ONE_META_DESCRIPTION,
});

export default function XOnePage() {
  const spares = rows.filter(row => row.models.includes("X-One"));
  const product = {
    "@context": "https://schema.org", "@type": "ProductGroup", "@id": absoluteUrl("/products/x-one/#product-group"), productGroupID: "x-one", variesBy: ["https://schema.org/color"], name: "Кофемолка Sanremo X-One",
    description: X_ONE_SEARCH_DESCRIPTION, brand: sanremoBrandSchema(),
    image: absoluteUrl("/photo/official/x-one.webp"), url: absoluteUrl("/products/x-one/"),
    hasVariant: xOneEntries.filter((item) => item.rrp > 0).map((item) => ({
      "@type": "Product", name: `Sanremo X-One ${xOneEntryColor(item)}`,
      "@id": absoluteUrl(xOneProductPath(item)) + "#product",
      sku: item.code, color: xOneEntryColor(item), description: X_ONE_SEARCH_DESCRIPTION,
      brand: sanremoBrandSchema(),
      image: xOneProductImage(item) ? absoluteUrl(xOneProductImage(item)!) : undefined,
      url: absoluteUrl(xOneProductPath(item)),
      offers: { "@type": "Offer", price: item.rrp, priceCurrency: "RUB",
        availability: item.availability === "reserved" ? "https://schema.org/OutOfStock" : item.availability === "on_order" ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
        url: absoluteUrl(xOneProductPath(item)), seller: { "@type": "Organization", name: "BIO" },
      },
    })),
  };
  return <><Header active="/products" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/products/", label: "Кофемашины" }, { href: "/products/grinders/", label: "Кофемолки" }, { label: "X-One" }]} /><main><XOnePicker stamp={<CatalogStamp url={product.url} name={product.name} />} variants={xOneVariants} entries={xOneEntries} />{spares.length > 0 && <section className="wrap section-tight">
    <h2>Запчасти для кофемолки Sanremo X-One</h2>
    <p>Выберите артикул и укажите серийный номер кофемолки для проверки исполнения.</p>
    <ul>{spares.map(part => <li key={part.code}>
      <a className="link-arrow" style={{display:"inline-flex",minHeight:44,alignItems:"center"}} href={"/parts/?q=" + encodeURIComponent(part.code)}>{part.name}</a>
    </li>)}</ul>
  </section>}<SeoUpgradeBlock path="/products/x-one/" openFaqCount={3} /></main><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(product) }} /><Footer /></>;
}
