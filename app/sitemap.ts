import { coreModelVisuals } from "@/lib/core-model-visuals";
import { editorialOffer } from "@/lib/editorial-offers";
import { sections, partPath } from "./parts/sections";
import type { MetadataRoute } from "next";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import revisions from "../data/sitemap-revisions.json";
import { execFileSync } from "node:child_process";
import { families, models, officialImageForFamily, skuHeroMedia, skusOfModel } from "@/lib/catalog";
import { SITE_URL } from "@/lib/seo";
import { xOneEntries, xOneProductImage } from "@/lib/x-one";
import { detailedCases, sanremoCases } from "@/lib/cases";
import { newsPosts } from "@/lib/news";
import { worldPosts } from "@/lib/world-posts";
import { solutionLandings } from "@/lib/solution-landings";

export const dynamic = "force-static";

// The static builder can omit .git. Only use a reviewed editorial date for
// the exact source revision. Never substitute deployment time or file mtime.
const verified = new Map(revisions.map(row => [row.path, row]));
const reviewedCache = new Map<string, string | undefined>();
function reviewedDate(path: string) {
  if (reviewedCache.has(path)) return reviewedCache.get(path);
  const row = verified.get(path);
  if (!row) return;
  try {
    const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
    const date = hash === row.sha256 ? row.date : undefined;
    reviewedCache.set(path, date);
    return date;
  } catch { return; }
}

const modifiedCache = new Map<string, string | undefined>();
// Shared templates may change just one family or solution. Apply a route
// restriction only while the reviewed file hash still matches this revision.
function lastModified(paths: string[], route?: string): Date | undefined {
  const dates = paths.map((path) => {
    if (!modifiedCache.has(path)) {
      let date: string | undefined;
      try {
        const recorded = execFileSync("git", ["--literal-pathspecs", "log", "-1", "--format=%cs", "--", path], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
        if (recorded) date = recorded;
      } catch { /* Без истории Git достоверная дата изменения неизвестна. */ }
      modifiedCache.set(path, date ?? reviewedDate(path));
    }
    const revision = verified.get(path);
    if (route && revision?.changedRoutes && !revision.changedRoutes.includes(route) && reviewedDate(path)) {
      return revision.previousDate;
    }
    return modifiedCache.get(path);
  });
  const latest = dates.filter((date): date is string => Boolean(date)).sort().at(-1);
  return latest ? new Date(`${latest}T00:00:00Z`) : undefined;
}

function modelImages(slug: string) {
  return [...new Set(skusOfModel(slug).flatMap(sku => {
    const media = skuHeroMedia(sku);
    return media.exact && media.image?.startsWith("/photo/") ? [SITE_URL + media.image] : [];
  }))];
}

function photos(paths: (string | null | undefined)[]) {
  return [...new Set(paths.filter((src): src is string => !!src?.startsWith("/photo/"))
    .map(src => new URL(src, SITE_URL).href))];
}

function routePhotos(route: string) {
  if (["/compare", "/guide/kofemashina-dlya-kofejni", "/guide/dvuhgruppnaya-kofemashina"].includes(route)) return photos(["zoe-competition", "d8", "d8-pro", "cafe-racer"].map(slug => {
    const offer = editorialOffer(slug, 2);
    return offer && skuHeroMedia(offer.sku).exact ? offer.image : null;
  }));
  if (route === "/products/x-one") return photos(xOneEntries.map(xOneProductImage));
  // Projects with their own story already have a separate image entry.
  if (route === "/cases") return photos(sanremoCases.filter(entry => !entry.page).flatMap(entry => entry.photos.map(photo => photo.value)));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const contentFiles: Record<string, string[]> = {
    "/cases": ["app/components/CommercialReference.tsx"],
    "/guide/ekonomika-kofejni": ["lib/opening-list.mjs", "app/guide/BusinessEconomics.tsx","lib/business-economics.mjs","lib/business-buyer-questions.ts"],
    "/guide/oborudovanie-dlya-kofejni": ["app/guide/OpeningPrint.tsx", "app/guide/CafePlanning.tsx", "lib/opening-list.mjs"],
    "/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny": ["app/guide/PremisesCheck.tsx"],
    "/guide/novaya-ili-bu-kofemashina": ["lib/business-buyer-questions.ts"],
    "/products": ["lib/seo-upgrade-content.ts"],
    "/compare": ["app/compare/D8Pairs.tsx", "lib/d8-pairs.mjs", "app/components/SeoPackageApprovedCopy.tsx", "app/compare/CompareClient.tsx","lib/comparison-quote.ts","app/components/CoreModelDecision.tsx","app/components/BarDecisions.tsx","app/components/ShopDecisions.tsx", "app/components/CommercialReference.tsx"],
    "/guide/kofemashina-dlya-kofejni": ["app/guide/kofemashina-dlya-kofejni/RushTest.tsx", "app/guide/kofemashina-dlya-kofejni/rush-test.mjs", "app/components/CoreModelDecision.tsx","app/components/BarDecisions.tsx","app/components/ShopDecisions.tsx", "app/components/BusinessSelection.tsx", "app/guide/CafePlanning.tsx", "app/components/ShiftAcceptance.tsx"],
    "/prices": ["app/prices/DeliveryQuote.tsx","app/prices/PriceChooser.tsx","app/components/BusinessSelection.tsx", "app/components/HorecaReference.tsx"],
    "/choose": ["app/choose/ChooserClient.tsx","app/choose/CounterFit.tsx","lib/counter-fit.mjs","app/choose/PersonalQuote.tsx"],
    "/documents": ["app/documents/DocumentLibrary.tsx"],
    "/leasing": ["app/leasing/equipment-cost.mjs", "app/leasing/LeasingRequest.tsx"],
    "/parts": ["app/parts/PartsClient.tsx"],
    "/products/x-one": ["app/components/ProductPurchase.tsx"],
    "/guide/dvuhgruppnaya-kofemashina": ["app/guide/dvuhgruppnaya-kofemashina/GroupDiagram.tsx", "app/guide/dvuhgruppnaya-kofemashina/TwoGroupShortlist.tsx", "app/guide/dvuhgruppnaya-kofemashina/PowerChoice.tsx", "app/components/CoreModelDecision.tsx","app/components/BarDecisions.tsx","app/components/ShopDecisions.tsx", "app/components/BusinessSelection.tsx"],
    "/guide/multiboylernaya-kofemashina": ["app/components/BarDecisions.tsx","app/components/ShopDecisions.tsx","app/components/BusinessSelection.tsx"],
    "/guide/kofemashina-dlya-malenkoj-kofejni": ["app/components/BusinessSelection.tsx"],
  };
  const routes = ["/guide/ekonomika-kofejni", "/guide/ezhednevnaya-chistka-sanremo-d8", "", "/about", "/about/world", "/bio", "/cases", "/choose", "/compare", "/compare/sanremo-vs-nuova-simonelli-appia", "/compare/sanremo-vs-rancilio-classe-5", "/compare/sanremo-vs-la-marzocco-linea", "/compare/sanremo-vs-victoria-arduino-eagle-one", "/compare/sanremo-vs-carimali", "/compare/sanremo-vs-la-cimbali", "/compare/sanremo-vs-fiamma", "/contacts", "/dealers", "/documents", "/faq", "/guide", "/guide/kofemolka-dlya-kofejni", "/guide/kupit-lizing-ili-arenda-kofemashiny", "/guide/oborudovanie-dlya-kofejni", "/guide/kofemashina-dlya-kofejni", "/guide/kofemashina-dlya-malenkoj-kofejni", "/guide/novaya-ili-bu-kofemashina", "/guide/kofemashina-dlya-restorana", "/guide/linejki-sanremo", "/guide/dvuhgruppnaya-kofemashina", "/guide/multiboylernaya-kofemashina", "/guide/rozhkovaya-kofemashina-ili-superavtomat", "/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny", "/leasing", "/news", "/parts", "/prices", "/order-terms", "/delivery", "/returns", "/privacy", "/products", "/products/grinders", "/products/x-one", "/products/napoli", "/products/cube", "/products/verona", "/products/verona-rs", "/products/torino", "/products/capri", "/service", "/solutions"];
  return [
    ...sections.map(({slug}) => ({ url: SITE_URL + partPath(slug), lastModified: lastModified(["app/parts/[slug]/page.tsx", "app/parts/sections.ts", "app/parts/compare.ts", "data/part-drawing-pages.json", "data/reviewed-part-models.json", "lib/verified-part-names.mjs", "app/parts/PartsClient.tsx", "data/bio-catalog.snapshot.json", "data/catalog.json", "data/capri-parts.json"]) })),
    ...routes.map((route) => ({ url: `${SITE_URL}${route}/`, images: routePhotos(route), lastModified: lastModified([`app${route || ""}/page.tsx`, ...(contentFiles[route] ?? []), ...(route.startsWith("/compare/sanremo-") ? ["app/compare/CompetitorComparison.tsx"] : []), ...(route === "/cases" ? ["data/cases.json", "lib/cases.ts", "app/cases/CaseCard.tsx"] : []), ...(["/products/verona", "/products/verona-rs","/products/cube","/products/napoli","/products/capri","/products/torino"].includes(route) ? ["app/components/ArchiveModelPage.tsx"] : [])], route) })),
    ...solutionLandings.map((entry) => ({ url: `${SITE_URL}/solutions/${entry.slug}/`, lastModified: lastModified(["app/solutions/[slug]/page.tsx","app/components/BarDecisions.tsx","app/components/ShopDecisions.tsx", "lib/solution-landings.ts", ...(entry.slug === "professionalnye-kofemashiny" ? ["app/components/BuyingTerms.tsx","app/components/SeoPackageApprovedCopy.tsx"] : []), ...(["professionalnye-kofemashiny","restoran","otel","pekarnya"].includes(entry.slug) ? ["app/components/HorecaReference.tsx"] : []), ...(["kofejnya","professionalnye-kofemashiny","set-kofeen"].includes(entry.slug) ? ["app/components/BusinessSelection.tsx"] : []), ...(["ofis","otel","restoran","pekarnya","kofe-s-soboj"].includes(entry.slug) ? ["app/solutions/StationQuote.tsx"] : [])], `/solutions/${entry.slug}`) })),
    ...["moskva", "sankt-peterburg"].map((city) => ({ url: `${SITE_URL}/dealers/${city}/`, lastModified: lastModified(["app/dealers/[city]/page.tsx", "data/catalog.json"]) })),
    ...families.map((family) => ({ url: `${SITE_URL}/products/${family.slug}/`, images: photos([officialImageForFamily(family.slug)]), lastModified: lastModified(["app/products/[family]/page.tsx", ...(["zoe", "d8", "cafe-racer"].includes(family.slug) ? ["app/components/FamilyTrials.tsx"] : []), ...(family.slug === "zoe" ? ["app/components/ZoeGrinderSpace.tsx", "lib/zoe-grinder-space.mjs", "app/components/ZoeCupFit.tsx", "lib/zoe-cup-fit.mjs"] : []), "app/components/CommercialReference.tsx", "app/components/SeoPackageApprovedCopy.tsx", ...(["zoe","d8","you","cafe-racer","opera","f18"].includes(family.slug) ? ["app/components/FamilyChoice.tsx"] : []), "lib/product-search.ts", "lib/seo-upgrade-content.ts", "lib/model-faq.ts", "data/catalog.json", "data/bio-catalog.snapshot.json"], `/products/${family.slug}`) })),
    ...models.map((model) => ({ url: `${SITE_URL}/products/${model.family}/${model.slug}/`, images: [...new Set([...modelImages(model.slug), ...photos([coreModelVisuals[model.slug]?.image])])], lastModified: lastModified(["app/products/[family]/[model]/page.tsx", ...(model.slug === "d8-pro" ? ["app/components/GroupRecipes.tsx", "app/components/SeoPackageApprovedCopy.tsx"] : []), "app/products/[family]/[model]/UnifiedProductCard.tsx", "app/components/BuyingTerms.tsx", "app/components/ProductPurchase.tsx", "app/components/CoreModelDecision.tsx","app/components/BarDecisions.tsx","app/components/ShopDecisions.tsx", "app/components/BusinessSelection.tsx", "app/components/CommercialReference.tsx", "app/components/ModelEconomics.tsx", "lib/business-buyer-questions.ts", "lib/core-model-visuals.ts", "lib/product-search.ts", "lib/seo-upgrade-content.ts", "lib/model-faq.ts", "data/catalog.json", "data/bio-catalog.snapshot.json"], `/products/${model.family}/${model.slug}`) })),
    ...detailedCases.map((entry) => ({ url: `${SITE_URL}/cases/${entry.slug}/`, images: [...new Set([entry.cover, ...entry.photos.map(photo => photo.value)])].map(src => new URL(src, SITE_URL).href), lastModified: lastModified(["app/cases/[slug]/page.tsx", "lib/cases.ts", "data/cases.json"]) })),
    ...worldPosts.map((post) => ({ url: `${SITE_URL}/about/world/${post.slug}/`, images: (post.images.length ? post.images : post.poster ? [post.poster] : []).map(src => SITE_URL + src), lastModified: lastModified(["data/world-posts.json", "app/about/world/[slug]/page.tsx"]) })),
    ...newsPosts.map((post) => ({ url: `${SITE_URL}/news/${post.slug}/`, lastModified: lastModified(["data/news.json", "app/news/[slug]/page.tsx"]) })),
  ];
}
