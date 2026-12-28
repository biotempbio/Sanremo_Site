import { BuyerDecisions } from "../BuyerDecisions";
import { BusinessFormats } from "@/app/components/BusinessSelection";
import { counterMachines } from "@/lib/counter-machines";
import { ResponsiveImage } from "@/app/components/ResponsiveImage";
import CounterSpace from "./CounterSpace";
import type { Metadata } from "next";
import { Header, Footer } from "@/app/components/Chrome";
import { Crumbs } from "@/app/components/Bits";
import SeoPackageCopyBody, { approvedQuestions } from "@/app/components/SeoPackageCopyBody";
import { seoPackageApprovedCopy } from "@/app/components/SeoPackageApprovedCopy";
import { GuideProductCard } from "../GuideEditorial";
import { pageMetadata } from "@/lib/page-metadata";
import { editorialOffer } from "@/lib/editorial-offers";
import { articleSchema, faqSchema, jsonLd } from "@/lib/seo";

const entry = seoPackageApprovedCopy["/guide/kofemashina-dlya-malenkoj-kofejni/"];
export const metadata: Metadata = pageMetadata(entry.path, {
  title: entry.title,
  description: entry.description,
});

export default function SmallCoffeeShopGuide() {
  const offer = editorialOffer("zoe-compact");
  const examples = counterMachines.filter(machine => machine.groups <= 2).flatMap(machine => {
    const option = editorialOffer(machine.slug, machine.groups);
    return option ? [{ name: option.model.name, code: option.sku.code, href: option.href, width: machine.width, depth: machine.depth }] : [];
  });
  const article = {
    ...articleSchema(entry.h1, entry.description, entry.path),
    datePublished: undefined,
    dateModified: undefined,
  };

  return <>
    <Header active="/guide/" />
    <Crumbs items={[{ href: "/", label: "Главная" }, { href: "/guide/", label: "Как выбрать" }, { label: "Маленькая кофейня" }]} />
    <main className="wrap editorial-guide">
      <header className="editorial-guide-head">
        <div className="editorial-guide-intro">
          <p className="eyebrow">Выбор кофемашины</p>
          <h1>{entry.h1}</h1>
          <p className="lead">{entry.intro}</p>
        </div>
        {offer?.image && <div className="editorial-guide-photo">
          <ResponsiveImage src={offer.image} width={900} height={900} priority alt="Sanremo Zoe Compact для кофейной стойки" />
        </div>}
      </header>
      <div className="editorial-guide-layout">
        <div className="editorial-guide-body seo-package-copy">
          <CounterSpace examples={examples} />
          <SeoPackageCopyBody path={entry.path} includeIntro={false} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(faqSchema(approvedQuestions(entry.path)))}}/>
        </div>
        <aside className="editorial-guide-aside">
          <h2>Сравнить исполнения</h2>
          <GuideProductCard slug="zoe-compact" />
          <a className="btn" href="/choose/">Подобрать по задаче</a>
        </aside>
      </div>
      <BuyerDecisions topic="opening" />
      <BusinessFormats kind="small" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(article) }} />
    </main>
    <Footer />
  </>;
}
