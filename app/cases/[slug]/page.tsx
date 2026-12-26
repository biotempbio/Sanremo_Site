import { RequestLink } from "@/app/components/RequestLink";
import styles from "@/app/components/ProjectPath.module.css";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header, Footer } from "../../components/Chrome";
import { Crumbs } from "../../components/Bits";
import { ResponsiveImage } from "../../components/ResponsiveImage";
import { detailedCases } from "@/lib/cases";
import { absoluteUrl, articleSchema, jsonLd } from "@/lib/seo";

const projectChoices: Record<string, { heading: string; href: string; label: string; task: string }> = {
  "st-riders": {
    heading: "Как разместить F18 в узком зале?",
    href: "/guide/oborudovanie-dlya-kofejni/#counter",
    label: "Проверить размеры стойки",
    task: "Сравните исполнения F18 для открытой стойки. Хочу проверить глубину столешницы и место для кофемолки.",
  },
  "utk-xsai": {
    heading: "Какая Zoe поместится за окном выдачи?",
    href: "/solutions/kofe-s-soboj/",
    label: "Оборудование для кофе с собой",
    task: "Прошу подобрать Zoe для стойки с окном выдачи и сравнить габариты доступных версий.",
  },
  litsey: {
    heading: "Как подобрать машину к витрине с выпечкой?",
    href: "/solutions/pekarnya/",
    label: "Комплектация для пекарни",
    task: "Помогите подобрать Café Racer для кафе с выпечкой, заказами в зале и выдачей с собой.",
  },
};

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return detailedCases.map((entry) => ({ slug: entry.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = detailedCases.find((item) => item.slug === slug);
  if (!entry) return {};
  const topic = entry.model ? `Sanremo ${entry.model.value}` : "Sanremo";
  return pageMetadata(`/cases/${slug}/`, { title: `${entry.name.value} — ${entry.city.value}: ${topic} за стойкой`, description: entry.summary.value, openGraph: { images: [entry.cover] } }, entry.cover);
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const entry = detailedCases.find((item) => item.slug === slug);
  if (!entry) notFound();
  const choice = projectChoices[slug];
  const exactModelPath = slug === "coffee-combo" ? "/products/d8/d8/" : slug === "litsey" ? "/products/cafe-racer/cafe-racer/" : null;
  const title = `${entry.name.value} — ${entry.city.value}`;
  const coverPhoto = entry.photos.find((photo) => photo.value === entry.cover);
  const gallery = entry.photos.filter((photo) => photo.value !== entry.cover);
  const hasPhotoDimensions = gallery.every((photo) => photo.width && photo.height);
  const schema = { ...articleSchema(`${title}${entry.model ? ` — Sanremo ${entry.model.value}` : ""}`, entry.summary.value, `/cases/${slug}/`), image: [entry.cover, ...entry.photos.map((photo) => photo.value).filter((photo) => photo !== entry.cover)].map(absoluteUrl), about: entry.model ? { "@type": "Thing", name: `Sanremo ${entry.model.value}`, url: absoluteUrl(`/products/${entry.model.family}/`) } : undefined };
  return <><Header active="/cases" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/cases/", label: "Кейсы" }, { label: entry.name.value }]} />
    <main>
      <article className="wrap case-story">
        <header className="case-story-head"><div><p className="eyebrow">{entry.format.value} · {entry.city.value}</p><h1>{title}</h1><p className="lead">{entry.summary.value}</p></div>
          <div className="case-story-facts"><div><span>Адрес</span><b>{entry.address?.value ?? entry.city.value}</b></div>{entry.website && <div><span>Партнёр</span><b><a href={entry.website.value} target="_blank" rel="noopener noreferrer">Сайт партнёра</a></b></div>}{entry.model && <div><span>Кофемашина</span><b><a href={`/products/${entry.model.family}/`}>Sanremo {entry.model.value}</a></b></div>}{entry.groups && <div><span>Группы</span><b>{entry.groups.value}</b></div>}{entry.baristas && <div><span>Бариста за стойкой</span><b>{entry.baristas.value}</b></div>}{entry.networkSize && <div><span>Сеть</span><b>{entry.networkSize.value}</b></div>}</div>
        </header>
        <figure className={`case-story-hero${coverPhoto?.width && coverPhoto?.height ? " case-story-hero-natural" : ""}${coverPhoto?.width && coverPhoto?.height && coverPhoto.height > coverPhoto.width ? " case-story-hero-portrait" : ""}`} style={coverPhoto?.width && coverPhoto?.height ? { aspectRatio: `${coverPhoto.width}/${coverPhoto.height}` } : undefined}><ResponsiveImage src={entry.cover} alt={coverPhoto?.alt ?? `${entry.name.value} — общий вид кофейной стойки`} width={coverPhoto?.width ?? 1536} height={coverPhoto?.height ?? 1024} priority sizes={coverPhoto?.width && coverPhoto.height
          ? coverPhoto.height > coverPhoto.width ? "(max-width: 580px) 92vw, 533px" : "(max-width: 1200px) 92vw, 1100px"
          : "92vw"} /></figure>
        <div className="case-story-body">{entry.story?.map((paragraph, index) => <p key={index}>{paragraph.value}</p>)}
          {slug === "coffee-combo" && <section><h2>Как проверить, нужна ли третья группа</h2>
            <p>В Coffee Combo за стойкой работают три бариста. Чтобы оценить свою точку, отметьте в часы пик каждый случай, когда две группы заняты, а третий холдер уже готов к проливу. Отдельно запишите ожидание у кофемолки и на выдаче.</p>
            <p><a href="/products/d8/#d8-comparison">Сравнить D8 и D8 PRO</a> · <a href="/products/d8/d8/#group-offers">Исполнения D8 на 1–3 группы</a> · <a href="/solutions/kofe-s-soboj/">Подобрать оборудование для кофе с собой</a></p></section>}
          {slug === "sibaristica-moskva" && <section><h2>Что проверить на дегустации перед покупкой</h2>
            <p>Возьмите зерно из своего меню. Приготовьте эспрессо и молочный напиток с одинаковой закладкой. Попросите второго бариста повторить рецепт и запишите, какие настройки пришлось менять. Так можно оценить, насколько легко передать рецепт следующей смене.</p>
            <p><a href="/guide/kofemolka-dlya-kofejni/#standards">Проверить темп помола</a> · <a href="/solutions/kofejnya/">Выбрать машину для кофейни</a></p></section>}
          {slug === "utk-xsai" && <section><h2>Выбор Zoe для стойки с окном выдачи</h2><p>Измерьте свободное место для машины, кофемолки и выдачи заказов. Сопоставьте <a href="/products/zoe/zoe-competition/">Zoe Competition</a> и <a href="/products/zoe/zoe-compact/">Zoe Compact</a> по ширине и высоте группы. Условия установки проверьте по конкретному исполнению.</p></section>}
          {slug === "litsey" && <section><h2>Открытая стойка с Café Racer</h2><p>При выборе машины для кафе с посадкой и выпечкой проверьте глубину рабочей поверхности, место для молочной станции и порядок выдачи. В <a href="/products/cafe-racer/">линейке Café Racer</a> можно сравнить число групп, а в <a href="/products/cafe-racer/cafe-racer/#product-availability">таблице исполнений</a> — отделки, цены и наличие.</p></section>}
          {["utk-xsai","coffee-combo","litsey"].includes(slug) && <section id="project-economics"><h2>Как оценить похожий проект по собственному меню</h2>{slug==="utk-xsai" ? <p>Кофейная зона XSAI использует Zoe для эспрессо, отдельно есть фильтр и холодные напитки. При расчёте подобной точки учитывайте только напитки, которые будут готовиться на рожковой машине. Состав комплекта и загрузку оцените по своему помещению.</p> : slug==="coffee-combo" ? <p>В Coffee Combo три бариста и D8 на три группы. Для сопоставления запишите фактическое количество заказов и ожидания готового рожка, затем сравните смету 2GR и 3GR. Отдельно учтите обслуживание и электроэнергию.</p> : <p>В кафе Лицей Café Racer используется в формате с выпечкой, завтраками и горячими блюдами. При планировании похожего проекта считайте кофейные напитки отдельно от выручки кухни и учитывайте одновременные заказы в зале и навынос.</p>}<p><a href="/guide/ekonomika-kofejni/#business-economics">Рассчитать себестоимость чашки и вложения для своего заведения</a> · <a href="/guide/kofemashina-dlya-kofejni/#daily-capacity">Проверить пиковую нагрузку</a></p></section>}
          {entry.quote && <blockquote>«{entry.quote.value}»</blockquote>}
          {entry.model ? <p>Характеристики и доступные версии — на странице <a href={exactModelPath ?? `/products/${entry.model.family}/`}>Sanremo {entry.model.value}</a>.</p> : <p>Кофемашины и доступные исполнения — в <a href="/products/">каталоге Sanremo</a>. Адреса партнёров для знакомства с оборудованием — в разделе <a href="/dealers/?filter=showroom">«Шоурумы»</a>.</p>}
        </div>
        <div className={`case-gallery${hasPhotoDimensions ? " case-gallery-proportional" : ""}`} aria-label="Фотографии проекта">{gallery.map((photo, index) => <figure key={photo.value} className={photo.width && photo.height && photo.width > photo.height ? "case-photo-landscape" : undefined} style={hasPhotoDimensions && photo.width && photo.height ? { aspectRatio: `${photo.width}/${photo.height}` } : undefined}><ResponsiveImage src={photo.value} alt={photo.alt ?? `${entry.name.value} — фото ${index + 2}`} width={photo.width ?? 1536} height={photo.height ?? 1024} sizes={photo.width && photo.height && photo.width > photo.height && hasPhotoDimensions ? "90vw" : hasPhotoDimensions ? "(max-width: 620px) 100vw, (max-width: 980px) 50vw, 33vw" : "(max-width: 620px) 100vw, 50vw"} /></figure>)}</div>
        <aside className={styles.next}>
          {slug === "coffee-combo" ? <>
            <h2>Две группы или три для вашей точки?</h2>
            <p>Запишите число напитков за самые загруженные 15 минут и измерьте стойку. Между корпусами D8 на две и три группы разница в ширине 228 мм.</p>
            <p><a href="/guide/oborudovanie-dlya-kofejni/#counter">Проверить место на стойке</a> · <a href="/products/d8/d8/">Цены и исполнения D8</a></p>
            <RequestLink origin="project" className="btn btn-solid" model="D8" format="Кофейня" task="Ориентир — Coffee Combo в Москве. Прошу сравнить D8 на две и три группы для моей стойки по габаритам, цене и сроку поставки.">Сравнить два варианта D8 с менеджером</RequestLink>
          </> : slug === "sibaristica-moskva" ? <>
            <h2>Проверьте свой рецепт в шоуруме</h2>
            <p>Перед поездкой согласуйте доступные модели и возможность дегустации на своём зерне.</p>
            <RequestLink origin="project" className="btn btn-solid" task={`Интересует шоурум ${title}. Хочу уточнить доступные модели Sanremo и возможность дегустации на своём зерне.`}>Уточнить условия визита</RequestLink>
          </> : choice ? <>
            <h2>{choice.heading}</h2>
            <p><a href={choice.href}>{choice.label}</a></p>
            <RequestLink origin="project" className="btn btn-solid" task={`Ориентир — ${title}. ${choice.task}`}>Подобрать {entry.model?.value} для своей стойки</RequestLink>
          </> : <RequestLink origin="project" className="btn btn-solid" task={`Ориентир — ${title}. Прошу подобрать кофемашину для моей точки.`}>Подобрать оборудование</RequestLink>}
        </aside>
        <p className="case-back"><a className="btn" href="/cases/">Все проекты</a></p>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    </main><Footer /></>;
}
