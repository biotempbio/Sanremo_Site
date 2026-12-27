import D8Pairs from "./D8Pairs";
import { CommercialReference } from "@/app/components/CommercialReference";
import { CoreModelSelection } from "@/app/components/CoreModelDecision";
import SeoPackageComparison from "@/app/components/SeoPackageComparison";
import { renderInline } from "@/app/components/SeoPackageCopyBody";
import { seoPackageApprovedCopy } from "@/app/components/SeoPackageApprovedCopy";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import CompareClient from "./CompareClient";

export const metadata: Metadata = pageMetadata("/compare/", {
  title: "Сравнение линеек кофемашин Sanremo",
  description: "Сравнение кофемашин Sanremo по числу групп, бойлерной системе, управлению и исполнениям. Разберите различия D8 и D8 PRO и подберите модель для кофейни.",
});

export default function ComparePage() {
  return <><Header active="/compare" /><Crumbs items={[{ href: "/", label: "Главная" }, { label: "Сравнение линеек" }]} />
    <main className="section wrap">
      <h1>Сравнение линеек</h1>
      <p className="lead" style={{ maxWidth: "74ch", marginTop: 14 }}>{renderInline(seoPackageApprovedCopy["/compare/"].intro, "compare-intro")}</p>
      <CommercialReference />
      <D8Pairs />
      <CoreModelSelection />
      <CompareClient />
      <a className="btn" href="/guide/#comparisons">Сравнить с другими марками →</a>
      <SeoPackageComparison />
    </main><Footer /></>;
}
