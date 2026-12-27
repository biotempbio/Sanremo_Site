import CounterFit from "./CounterFit";
import { verifiedCoreDimensions } from "@/lib/comparison-specifications";
import { shopProducts } from "@/lib/shop-catalog";
import { skuProductPath } from "@/lib/product-search";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import ChooserClient, { ChooserModel } from "./ChooserClient";
import { architectureForModel, models, familyBySlug, skusOfModel, stockUnitsOfModel, VOLUME_BANDS } from "@/lib/catalog";
import { SeoUpgradeBlock } from "../components/SeoUpgrade";

export const metadata: Metadata = pageMetadata("/choose/", {
  title: "Подбор кофемашины по формату бизнеса и потоку",
  description:
    "Подберите кофемашину Sanremo по формату заведения, потоку, меню, группам и бюджету. Сравните подходящие конфигурации, их цены и наличие.",
});

export default function ChoosePage() {
  const fitRows = ["zoe-competition","d8","d8-pro","cafe-racer"].flatMap(slug =>
    skusOfModel(slug).filter(s=>s.groups && s.rrp>0).map(s=>{
      const size=verifiedCoreDimensions(slug,s.groups,s.groupHeight);
      return {slug,name:s.modelName,code:s.code,sku:s.vendorCode||s.code,href:skuProductPath(s),
        width:size?.w??null,depth:size?.d??null,height:s.groupHeight,volts:s.voltage,power:s.power,
        price:s.rrp,stock:s.free>0,groups:s.groups!,finish:[s.edition!=="Base"&&s.edition,s.color].filter(Boolean).join(" · ")||s.code};
    })).sort((a,b)=>a.price-b.price);
  const rows: ChooserModel[] = models.map((m) => {
    const f = familyBySlug(m.family)!;
    const sk = skusOfModel(m.slug);
    const widths = sk.map((s) => s.sizeNet?.w).filter((w): w is number => !!w);
    const powers = sk.map((s) => s.power).filter((p): p is number => !!p);
    return {
      variants: sk.map(s => ({
        code: s.code, groups: s.groups, width: s.sizeNet?.w ?? null, price: s.rrp,
        free: s.free, href: skuProductPath(s), options: s.options,
      })),
      slug: m.slug,
      name: m.name,
      family: m.family,
      familyName: f.name,
      tagline: f.tagline,
      architecture: architectureForModel(m),
      scenarios: f.scenarios,
      groups: m.groupsAvailable,
      priceFrom: m.priceFrom,
      stockUnits: stockUnitsOfModel(m.slug),
      options: m.optionsAvailable,
      volumeBands: VOLUME_BANDS.filter((b) => b.models.includes(m.slug)).map((b) => b.id),
      minWidth: widths.length ? Math.min(...widths) : null,
      maxPower: powers.length ? Math.max(...powers) : null,
    };
  });

  return (
    <>
      <Header active="/choose" />
      <Crumbs items={[{ href: "/", label: "Главная" }, { label: "Подобрать" }]} />
      <main>
        <section className="wrap" style={{ paddingBottom: 30 }}>
          <div className="sec-head">
            <div>
              <p className="eyebrow">Подбор по задаче</p>
              <h1>
                Какая кофемашина нужна вашему заведению
              </h1>
            </div>
            <div>
              <p className="lead" style={{ marginBottom: 12 }}>
                Шесть вопросов о формате, меню и планах вашей кофейни — чтобы последовательно
                сузить выбор до подходящих моделей и получить обоснованные рекомендации. Если размеры уже известны, <a href="#counter-fit" style={{textDecoration:"underline"}}>подберите машину по ширине, глубине и питанию</a>.
              </p>
            </div>
          </div>
        </section>
        
        <section className="wrap section-tight">
          <ChooserClient models={rows} equipment={shopProducts().map(({code,name,price,free,url})=>({code,name,price,free,url}))} />
        </section>
        <div className="wrap"><CounterFit rows={fitRows}/></div>
        <section className="wrap section-tight"><div className="callout"><h2 style={{ fontSize: 28 }}>Разобраться перед подбором</h2><p>Что меняют группы, архитектура бойлеров и электропитание? Ответы собраны в гиде.</p><a href="/guide/kofemashina-dlya-kofejni/">Гид для кофейни →</a> · <a href="/guide/linejki-sanremo/">Сравнить линейки →</a></div></section>
      <SeoUpgradeBlock path="/choose/" />
      </main>
      <Footer />
    </>
  );
}
