import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { FaqBlock } from "../components/GuideBlocks";
import { modelBySlug, modelPath, officialImageForModel } from "@/lib/catalog";
import { faqSchema, jsonLd, type Question } from "@/lib/seo";
import { ArenzaCalculator } from "./ArenzaCalculator";
import { LeasingRequest } from "./LeasingRequest";
import { leasingModelOptions } from "@/lib/leasing-options";
import { GuideModelPrice } from "../guide/GuideEditorial";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";

export const metadata: Metadata = pageMetadata("/leasing/", {
  title: "Кофемашина в лизинг для кофейни | Sanremo",
  description: "Кофемашина Sanremo в лизинг для кофейни и ресторана. Выберите модель, оставьте заявку и получите индивидуальные условия от лизингового партнёра Аренза.",
});

const questions: Question[] = [
  { question: "Кто может купить кофемашину в лизинг?", answer: "Заявку могут подать юридические лица и индивидуальные предприниматели. Решение и условия определяет Аренза после рассмотрения документов." },
  { question: "Какие документы нужны?", answer: "Менеджер подготовит список документов под вашу компанию и выбранную машину. Окончательный перечень подтвердит Аренза." },
  { question: "Сколько времени занимает оформление?", answer: "Срок зависит от рассмотрения заявки и готовности документов. После обращения менеджер расскажет о следующих шагах." },
  { question: "Что происходит с гарантией и сервисом?", answer: "Гарантия 12 месяцев с даты продажи. Гарантийное и сервисное обслуживание — через дилеров и сервисных партнёров BIO; монтаж и запуск — тоже они." },
  { question: "Можно ли выбрать конкретное исполнение?", answer: "Да. Укажите модель, число групп и нужное исполнение в заявке. Из карточки машины эти данные подставятся автоматически." },
  { question: "Какие аванс, срок и ежемесячный платёж?", answer: "Предварительный платёж можно рассчитать в калькуляторе на этой странице. Аванс, срок, график платежей и выкуп Аренза определяет после рассмотрения заявки." },
  { question: "Можно ли купить машину без лизинга?", answer: "Да, выберите исполнение в каталоге и оформите заказ через корзину либо обратитесь к дилеру. Менеджер уточнит поставку и подготовит счёт." },
];
const steps = [
  ["Заявка", "Вы выбираете машину и оставляете контакты на сайте."],
  ["Документы", "Менеджер уточняет исполнение и помогает подготовить документы."],
  ["Решение", "Аренза рассматривает заявку и предлагает условия для вашей компании."],
  ["Покупка", "После заключения договора Аренза покупает машину и передаёт её вам."],
  ["Запуск", "Монтаж и запуск выполняют дилеры и сервисные партнёры."],
] as const;
const chosen = ["zoe-compact", "d8", "f18-sb", "cafe-racer"].map(modelBySlug).filter((model) => model !== undefined);

export default function LeasingPage() {
  return <><Header active="/solutions/" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/solutions/", label: "Решения" }, { label: "Лизинг" }]} />
    <main className="leasing-page">
      <section className="wrap leasing-hero"><div className="leasing-hero-copy"><p className="eyebrow">Для кофейни и ресторана</p><h1>Кофемашина Sanremo в лизинг</h1><p className="lead">Выберите машину, а условия покупки рассчитаем под вашу компанию. Партнёр по лизингу — Аренза.</p><div className="leasing-hero-actions"><a className="btn btn-solid" href="#leasing-request">Оставить заявку</a></div></div><div className="leasing-hero-photo"><img src={officialImageForModel("f18-sb") ?? ""} alt="Профессиональная кофемашина Sanremo F18 Single Boiler" /></div></section>
      
      <section className="wrap section-tight leasing-section leasing-editorial" aria-labelledby="leasing-project-heading">
        <div className="leasing-section-head"><p className="eyebrow">Покупка оборудования</p><h2 id="leasing-project-heading">Машина для вашего проекта</h2></div>
        <div className="leasing-editorial-body">
          <p className="leasing-editorial-lead">Профессиональная кофемашина Sanremo для новой или действующей кофейни — без единовременной оплаты всей стоимости.</p>
          <div className="leasing-editorial-details">
            <div><h3>Выбор и оформление</h3><p>Выберите модель и исполнение в <a href="/products/">каталоге</a>, укажите количество машин и оставьте заявку. Из карточки название и артикул перенесутся в форму автоматически.</p><p>Менеджер уточнит комплектацию и подготовит документы. Аренза рассмотрит заявку, предложит условия и после заключения договора приобретёт оборудование для вашей компании.</p></div>
            <div><h3>Запуск и обслуживание</h3><p>Монтаж, подключение и запуск выполняют дилеры и сервисные партнёры Sanremo в России.</p><p>По вопросам гарантии обратитесь к дилеру, у которого приобретена машина. Если модель ещё не выбрана, поможет <a href="/choose/">подбор по задаче</a>.</p></div>
          </div>
        </div>
      </section>
      <section className="wrap section-tight leasing-section leasing-editorial" aria-labelledby="leasing-prepare-heading">
        <div className="leasing-section-head"><p className="eyebrow">До расчёта платежей</p><h2 id="leasing-prepare-heading">Что подготовить для заявки</h2></div>
        <div className="leasing-editorial-body">
          <ul className="leasing-preparation-list">
            <li><strong>Оборудование.</strong> Модель, артикул и исполнение: число групп, цвет и комплектация.</li>
            <li><strong>Количество.</strong> Число машин и кофемолок, если нужен комплект.</li>
            <li><strong>Компания и место установки.</strong> Данные ИП или юридического лица и город, где будет работать машина.</li>
          </ul>
          <div className="leasing-price-examples"><h3>Стоимость двухгруппных моделей</h3><dl>{["zoe-competition", "d8", "f18-mb"].map(modelBySlug).filter((model) => model !== undefined).map((model) => <div key={model.slug}><dt><a href={modelPath(model)}>{model.name}</a></dt><dd><GuideModelPrice slug={model.slug} /></dd></div>)}</dl></div>
          <p className="leasing-editorial-note">Предварительный платёж можно рассчитать в <a href="#leasing-calculator">калькуляторе Аренза</a>. Аванс, срок, график платежей и выкуп определяются после рассмотрения заявки.</p>
          <a className="leasing-reading-link" href="/guide/kupit-lizing-ili-arenda-kofemashiny/#total-cost">Сравнить покупку, лизинг и аренду →</a>
        </div>
      </section>
      <section className="wrap section-tight leasing-section"><div className="leasing-section-head"><p className="eyebrow">Пять шагов</p><h2>От выбора до запуска</h2></div><ol className="leasing-steps">{steps.map(([title, description]) => <li key={title}><b>{title}</b><p>{description}</p></li>)}</ol></section>
      <section className="wrap section-tight leasing-section"><div className="leasing-section-head"><p className="eyebrow">Выбор машины</p><h2>Начните с модели</h2><p>Посмотрите исполнения и характеристики, затем откройте заявку на лизинг из карточки выбранной машины.</p></div><div className="leasing-models">{chosen.map((model) => <a key={model.slug} href={modelPath(model)}><img src={officialImageForModel(model.slug) ?? ""} alt={`Sanremo ${model.name}`} /><strong>{model.name}</strong><span>Исполнения и характеристики</span></a>)}</div><p className="leasing-more"><a href="/choose/">Подбор по задаче</a><a href="/compare/">Сравнение линеек</a><a href="/dealers/">Где купить</a></p></section>
      <section className="wrap section-tight leasing-section" id="leasing-calculator"><div className="leasing-section-head"><p className="eyebrow">Предварительный расчёт</p><h2>Расчёт платежа</h2><p>Укажите стоимость оборудования, аванс и срок лизинга в калькуляторе Аренза. После рассмотрения заявки компания подготовит индивидуальные условия.</p></div><ArenzaCalculator /></section>
      <section className="wrap section-tight leasing-section"><div className="leasing-partner"><div><p className="eyebrow">Аренза 360</p><h2>Партнёр по лизингу</h2><p>Аренза 360 рассматривает заявки на приобретение оборудования Sanremo в лизинг и предлагает условия финансирования для компании.</p></div><div className="leasing-partner-logo"><img src="/brand/arenza-360.svg" alt="Аренза 360" width="228" height="46" loading="lazy" /></div></div></section>
      <section className="wrap section-tight leasing-section" id="leasing-request"><div className="leasing-section-head"><p className="eyebrow">Заявка на лизинг</p><h2>Получить условия для вашей компании</h2><p>Укажите машину и контакты. Менеджер свяжется с вами и подготовит заявку для Арензы.</p></div><LeasingRequest options={leasingModelOptions()} /></section>
      <section className="wrap section-tight leasing-section"><div className="leasing-section-head"><p className="eyebrow">Перед заявкой</p><h2>Частые вопросы</h2></div><FaqBlock questions={questions} title="" schema={false} /></section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(questions)) }} />
    <SeoUpgradeBlock path="/leasing/" includeFaq={false} />
      </main><Footer /></>;
}
