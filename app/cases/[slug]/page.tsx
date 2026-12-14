import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header, Footer } from "../../components/Chrome";
import { Crumbs } from "../../components/Bits";
import { ResponsiveImage } from "../../components/ResponsiveImage";
import { detailedCases } from "@/lib/cases";
import { absoluteUrl, articleSchema, jsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return detailedCases.map((entry) => ({ slug: entry.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = detailedCases.find((item) => item.slug === slug);
  if (!entry) return {};
  return pageMetadata(`/cases/${slug}/`, { title: `${entry.name.value} — ${entry.city.value}: Sanremo за стойкой`, description: entry.summary.value, openGraph: { images: [entry.cover] } }, entry.cover);
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const entry = detailedCases.find((item) => item.slug === slug);
  if (!entry) notFound();
  const title = `${entry.name.value} — ${entry.city.value}`;
  const coverPhoto = entry.photos.find((photo) => photo.value === entry.cover);
  const gallery = entry.photos.filter((photo) => photo.value !== entry.cover);
  const hasPhotoDimensions = gallery.every((photo) => photo.width && photo.height);
  const schema = { ...articleSchema(title, entry.summary.value, `/cases/${slug}/`), image: [entry.cover, ...entry.photos.map((photo) => photo.value).filter((photo) => photo !== entry.cover)].map(absoluteUrl), about: entry.model ? { "@type": "Product", name: `Sanremo ${entry.model.value}` } : undefined };
  return <><Header active="/cases" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/cases/", label: "Кейсы" }, { label: entry.name.value }]} />
    <main>
      <article className="wrap case-story">
        <header className="case-story-head"><div><p className="eyebrow">{entry.format.value} · {entry.city.value}</p><h1>{title}</h1><p className="lead">{entry.summary.value}</p></div>
          <div className="case-story-facts"><div><span>Адрес</span><b>{entry.address?.value ?? entry.city.value}</b></div>{entry.website && <div><span>Партнёр</span><b><a href={entry.website.value} target="_blank" rel="noopener noreferrer">Сайт партнёра</a></b></div>}{entry.model && <div><span>Кофемашина</span><b><a href={`/products/${entry.model.family}/`}>Sanremo {entry.model.value}</a></b></div>}{entry.groups && <div><span>Группы</span><b>{entry.groups.value}</b></div>}{entry.baristas && <div><span>Бариста за стойкой</span><b>{entry.baristas.value}</b></div>}{entry.networkSize && <div><span>Сеть</span><b>{entry.networkSize.value}</b></div>}</div>
        </header>
        <figure className={`case-story-hero${coverPhoto?.width && coverPhoto?.height ? " case-story-hero-natural" : ""}${coverPhoto?.width && coverPhoto?.height && coverPhoto.height > coverPhoto.width ? " case-story-hero-portrait" : ""}`} style={coverPhoto?.width && coverPhoto?.height ? { aspectRatio: `${coverPhoto.width}/${coverPhoto.height}` } : undefined}><ResponsiveImage src={entry.cover} alt={coverPhoto?.alt ?? `${entry.name.value} — общий вид кофейной стойки`} width={coverPhoto?.width ?? 1536} height={coverPhoto?.height ?? 1024} priority sizes="(max-width: 760px) 100vw, 90vw" /></figure>
        <div className="case-story-body">{entry.story?.map((paragraph, index) => <p key={index}>{paragraph.value}</p>)}
          {slug === "coffee-combo" && <section><h2>Как проверить, нужна ли третья группа</h2>
            <p>В Coffee Combo за стойкой работают три бариста. Чтобы оценить свою точку, отметьте в часы пик каждый случай, когда две группы заняты, а третий холдер уже готов к проливу. Отдельно запишите ожидание у кофемолки и на выдаче.</p>
            <p><a href="/products/#group-choice">Сравнить две версии D8</a> · <a href="/solutions/kofe-s-soboj/">Подобрать оборудование для кофе с собой</a></p></section>}
          {slug === "sibaristica-moskva" && <section><h2>Что проверить на дегустации перед покупкой</h2>
            <p>Возьмите зерно из своего меню. Приготовьте эспрессо и молочный напиток с одинаковой закладкой. Попросите второго бариста повторить рецепт и запишите, какие настройки пришлось менять. Так можно оценить, насколько легко передать рецепт следующей смене.</p>
            <p><a href="/guide/kofemolka-dlya-kofejni/#standards">Проверить темп помола</a> · <a href="/solutions/kofejnya/">Выбрать машину для кофейни</a></p></section>}
          {entry.quote && <blockquote>«{entry.quote.value}»</blockquote>}
          {entry.model ? <p>Характеристики и доступные версии — на странице <a href={`/products/${entry.model.family}/`}>Sanremo {entry.model.value}</a>.</p> : <p>Кофемашины и доступные исполнения — в <a href="/products/">каталоге Sanremo</a>. Адреса партнёров для знакомства с оборудованием — в разделе <a href="/dealers/?filter=showroom">«Шоурумы»</a>.</p>}
        </div>
        <div className={`case-gallery${hasPhotoDimensions ? " case-gallery-proportional" : ""}`} aria-label="Фотографии проекта">{gallery.map((photo, index) => <figure key={photo.value} className={photo.width && photo.height && photo.width > photo.height ? "case-photo-landscape" : undefined} style={hasPhotoDimensions && photo.width && photo.height ? { aspectRatio: `${photo.width}/${photo.height}` } : undefined}><ResponsiveImage src={photo.value} alt={photo.alt ?? `${entry.name.value} — фото ${index + 2}`} width={photo.width ?? 1536} height={photo.height ?? 1024} sizes={photo.width && photo.height && photo.width > photo.height && hasPhotoDimensions ? "90vw" : hasPhotoDimensions ? "(max-width: 620px) 100vw, (max-width: 980px) 50vw, 33vw" : "(max-width: 620px) 100vw, 50vw"} /></figure>)}</div>
        <p className="case-back"><a className="btn" href="/cases/">Все проекты</a></p>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    </main><Footer /></>;
}
