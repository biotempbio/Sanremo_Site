import { RequestLink } from "./RequestLink";
import { rows } from "../parts/sections";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "./Chrome";
import { BomberContextLinks } from "./BaristaAccessories";
import { Crumbs } from "./Bits";
import { ARCHIVE_MODELS, type ArchiveModelSlug } from "@/lib/archive-models";
import { money } from "@/lib/catalog";
import { plainArticle } from "@/lib/format";
import { capriParts, capriAvailability } from "@/lib/capri-parts";
import CapriPartsTable from "../products/capri/CapriPartsTable";


const ARCHIVE_COPY: Record<ArchiveModelSlug, { intro: string; heading: string; detail: string; service: string; source?: string }> = {
  napoli: { intro: "Sanremo Napoli — рычажная кофемашина из каталога производителя. В России линейка сохранена в архиве: новые поставки не ведутся.", heading: "Napoli: рычажная группа", detail: "При обращении в сервис укажите, какая группа требует внимания, и приложите фото рычага и шильдика. Это поможет отличить исполнение Napoli и подобрать документацию к вашей машине.", service: "Для запроса деталей группы, уплотнений или парового крана укажите серийный номер. Совместимость каждой позиции подтверждается при подборе.", source: "https://www.sanremomachines.com/wp-content/uploads/2020/10/NAPOLI.pdf" },
  cube: { intro: "Sanremo Cube — компактная одногруппная кофемашина. Производитель относит её к полупрофессиональному классу; в российской витрине модель находится в архиве поставок.", heading: "Cube и Cube R: уточните версию", detail: "На сайте производителя представлены Cube и Cube R. Для обслуживания важно указать полное обозначение с шильдика: версия влияет на выбор документации и деталей.", service: "Если обращение связано с подачей воды, напишите, как подключена ваша машина, и приложите фото подключения. Для запроса помпы, уплотнений или другой детали нужен серийный номер; наличие и совместимость подтвердит менеджер.", source: "https://www.sanremomachines.com/en/products/cube/" },
  verona: { intro: "Если на заводской табличке после Verona стоит обозначение RS, выберите раздел Verona RS.", heading: "Как подобрать запчасти для Verona", detail: "В обращении укажите точное название с заводской таблички, число групп и серийный номер: одного слова Verona недостаточно для выбора детали.", service: "При поиске уплотнений, крана или элемента управления приложите фото узла и его маркировки. Деталь подбирается для конкретной машины, а не только по названию линейки." },
  "verona-rs": { intro: "Убедитесь, что на заводской табличке указано Verona RS. Если маркировки RS нет, откройте раздел Verona.", heading: "Обслуживание Verona RS", detail: "Сохраните обозначение RS в запросе: в архиве есть и Verona, и Verona RS. Фото шильдика и нужного узла помогут уточнить версию до заказа запчасти.", service: "Опишите, на какой группе или узле проявляется неисправность, и укажите серийный номер. Сервис подтвердит состав работ и совместимость деталей." },
  torino: { intro: "Sanremo Torino находится в архиве российских поставок. Страница предназначена для действующих владельцев и не является предложением купить новую машину.", heading: "Запрос на обслуживание Torino", detail: "Для диагностики Torino укажите число групп, серийный номер и условия возникновения неисправности. Фото заводской таблички особенно полезно, если машина меняла владельца и исходные документы не сохранились.", service: "В запросе запчасти укажите старый артикул, если он известен, и приложите фото детали. Совместимость и возможность поставки подтверждаются до заказа." },
  capri: { intro: "Sanremo Capri снята с производства. Владельцам доступны каталог деталей, поиск по артикулу и запрос на обслуживание по серийному номеру.", heading: "", detail: "", service: "" },
};

export function archiveMetadata(slug: ArchiveModelSlug): Metadata {
  const { name } = ARCHIVE_MODELS[slug];
  return pageMetadata(`/products/${slug}/`, {
    title: `Sanremo ${name} — архив: сервис и запчасти`,
    description: slug === "verona" || slug === "verona-rs"
      ? `Sanremo ${name} снята с поставки в Россию. Сверьте маркировку, найдите запчасти или запросите подбор замены по размерам стойки и мощности.`
      : `Sanremo ${name} снята с поставки в Россию. Для владельцев: сервис в России, поиск совместимых запчастей по модели и помощь в выборе актуальной машины Sanremo.`,
  });
}

export function ArchiveModelPage({ slug }: { slug: ArchiveModelSlug }) {
  const model = ARCHIVE_MODELS[slug];
  const copy = ARCHIVE_COPY[slug];
  const sibling = slug === "verona" ? "verona-rs" : slug === "verona-rs" ? "verona" : null;
  const partsHref = `/parts/?q=${encodeURIComponent(model.partsQuery)}`;
  const tray = slug === "cube" && rows.find(row => row.models.includes("CUBE V A 1GR"));
  const cubeParts = slug === "cube" ? rows.filter(row => row.models.includes("Cube V / Cube R")) : [];
  const matchingParts = slug === "capri" ? capriParts : [];
  return <>
    <Header active="/products" />
    <Crumbs items={[{ href: "/", label: "Главная" }, { href: "/products/", label: "Кофемашины" }, { label: model.name }]} />
    <main>
      <section className="wrap section archive-hero">
        <div className="archive-hero-copy"><p className="eyebrow">Архивная модель Sanremo</p><h1>Sanremo {model.name}</h1>
          <p className="lead">{slug === "capri" ? "Модель снята с производства. Поможем с сервисом и запчастями." : "Модель снята с поставки в Россию."}</p>
          <p>{copy.intro}</p>
          {sibling ? <a className="link-arrow" href={`/products/${sibling}/`}>Sanremo {ARCHIVE_MODELS[sibling].name} →</a>
            : <p>Для точного подбора совместимых деталей и обслуживания укажите серийный номер и исполнение машины.</p>}
        </div>
        <aside className="archive-hero-panel"><span className="eyebrow">Для владельцев</span><strong>{model.name}</strong><p>Найдите запчасть или оставьте запрос на обслуживание машины.</p><a className="btn btn-solid" href={partsHref}>Сервис и запчасти →</a></aside>
      </section>

      {sibling && <section className="wrap section-tight guide-decision">
        <div>
          <h2>Чем заменить Sanremo {model.name}</h2>
          <p>Если нужны две группы, сравните <a href="/products/zoe/#family-prices">цены и подключение Zoe</a> и <a href="/products/d8/#family-prices">исполнения D8 и D8 PRO</a>.</p>
        </div>
        <div>
          <p>Укажите ширину свободного места на стойке, число групп и доступную мощность. Менеджер подберёт машину под вашу кофейню.</p>
          <RequestLink origin="selection" className="btn" task={`Ищу замену Sanremo ${model.name}. Прошу подобрать машину под мою стойку и сравнить стоимость, требования к подключению и сроки поставки.`}>Запросить подбор замены</RequestLink>
        </div>
      </section>}

      {copy.detail ? <section className="wrap section-tight"><h2>{copy.heading}</h2><p>{copy.detail}</p><p>{copy.service}</p>{copy.source ? <p className="small"><a href={copy.source} target="_blank" rel="noopener noreferrer">Документация Sanremo</a></p> : null}</section> : null}

      {cubeParts.length > 0 && <section className="wrap section-tight">
        <h2>Запчасти группы Cube V и Cube R</h2>
        <p>Выберите артикул, чтобы узнать цену и наличие. Для проверки исполнения укажите серийный номер машины.</p>
        <div className="grid g2">{cubeParts.map(part => <a className="small" style={{paddingBlock:14, borderBottom:"1px solid var(--line)"}} key={part.code} href={"/parts/?q=" + part.code}>{part.name}</a>)}</div>
      </section>}
      {tray && <section className="wrap section-tight"><h2>Каплесборник для Cube V A 1GR</h2>
        <a className="link-arrow" href={"/parts/?q=" + tray.code}>Запросить каплесборник без дренажа · {tray.article} →</a>
      </section>}
      {slug === "capri" ? <section className="wrap section-tight">
        <div className="sec-head"><div><p className="eyebrow">Каталог запчастей</p><h2>Детали для Capri · {matchingParts.length}</h2></div><p className="lead">Совместимость конкретной машины проверяем по серийному номеру.</p></div>
        <CapriPartsTable rows={matchingParts.map((part) => ({ code: part.code, name: part.name, article: plainArticle(part.article) ?? part.code, price: part.rrp > 0 ? money(part.rrp) : "Цена по запросу", stock: part.stock, availability: capriAvailability(part.stock) }))} />
        <a className="btn btn-solid" href={partsHref} style={{ marginTop: 24 }}>Заявка на сервис / запчасти</a>
      </section> : null}

      <section className="bg-gray"><div className="wrap section"><div className="grid g3">
        <div><p className="eyebrow">Владельцам</p><h2 style={{ fontSize: "clamp(23px,2.3vw,32px)" }}>Сервис</h2><p className="small">Диагностика, обслуживание и запрос работ по вашей машине.</p><a className="link-arrow" href="/service/">Перейти в сервис</a></div>
        <div><p className="eyebrow">Владельцам</p><h2 style={{ fontSize: "clamp(23px,2.3vw,32px)" }}>Запчасти</h2><p className="small">Найдите подходящую деталь по названию модели или отправьте запрос с серийным номером.</p><a className="link-arrow" href={partsHref}>Искать запчасти</a></div>
        <div><p className="eyebrow">Покупка и поддержка</p><h2 style={{ fontSize: "clamp(23px,2.3vw,32px)" }}>Официальные дилеры</h2><p className="small">Найдите партнёра в вашем регионе для консультации и дальнейшего обслуживания.</p><a className="link-arrow" href="/dealers/">Найти дилера</a></div>
      </div></div></section>

      {!sibling && <section className="wrap section"><div className="sec-head"><div><p className="eyebrow">Актуальная замена</p><h2>Подберём модель под ваш проект</h2></div><p className="lead">{slug === "capri" ? "Как и Verona, Capri осталась в архиве. Для новой кофейни сравните исполнения Zoe и подберите машину по потоку и меню." : "Подберём замену из текущих линеек Sanremo по вашему потоку и меню."}</p></div><a className="btn btn-solid" href="/choose/">Подобрать актуальную модель</a>{slug === "capri" ? <p className="small" style={{ marginTop: 16 }}><a href="/products/verona/">Сравнить с архивной Verona</a> · <a href="/products/zoe/">Посмотреть Zoe</a></p> : null}</section>}
    </main>
    <div className="wrap"><BomberContextLinks placement="product" /></div>
    <Footer />
  </>;
}
