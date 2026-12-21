import { families } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";
import { merchantCatalog } from "@/lib/merchant-catalog";
import { xmlText as xml } from "@/lib/merchant-feed-core.mjs";

export const dynamic = "force-static";

export function GET() {
  const categories = families.flatMap((family) => family.slug === "f18"
    ? [{ slug: "f18-sb", name: "F18 Single Boiler" }, { slug: "f18-mb", name: "F18 MB" }]
    : [{ slug: family.slug, name: family.name }]).map((category, index) => ({ ...category, id: index + 2 }));
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category.id]));
  const offers = merchantCatalog().filter(product => product.exclusions.length === 0).map(product => {
    const categoryId = product.categorySlug === "grinders" ? 100 : categoryBySlug.get(product.categorySlug);
    if (!categoryId) throw new Error("Missing merchant category: " + product.categorySlug);
    return `      <offer id="${xml(product.id)}" available="true">
        <url>${xml(absoluteUrl(product.url))}</url>
        <price>${product.price}</price><currencyId>RUR</currencyId>
        <categoryId>${categoryId}</categoryId>
        <picture>${xml(absoluteUrl(product.image!))}</picture>
        <vendor>Sanremo</vendor><model>${xml(product.modelName)}</model>
        <name>${xml(product.title)}</name>
        ${product.vendorCode ? `<vendorCode>${xml(product.vendorCode)}</vendorCode>` : ""}
        <description>${xml(product.description)}</description>
        ${product.color ? `<param name="Цвет">${xml(product.color)}</param>` : ""}
        ${product.groups ? `<param name="Количество групп">${xml(product.groups)}</param>` : ""}
      </offer>`;
  });
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<yml_catalog date="${new Date().toISOString()}">
  <shop>
    <name>Sanremo в России</name><company>ООО «КОМПАНИЯ БИО»</company><url>${xml(absoluteUrl("/"))}</url>
    <currencies><currency id="RUR" rate="1"/></currencies>
    <categories>
      <category id="1">Кофемашины</category>
${categories.map((category) => `      <category id="${category.id}" parentId="1">${xml(category.name)}</category>`).join("\n")}
      <category id="100">Кофемолки</category>
    </categories>
    <offers>
${offers.join("\n")}
    </offers>
  </shop>
</yml_catalog>`;
  return new Response(feed, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
