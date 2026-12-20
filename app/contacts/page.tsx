import { pageMetadata } from "@/lib/page-metadata";
import { organizationSchema, absoluteUrl, jsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { regionalDealerPath } from "@/lib/dealer-regions";
import { models, dealers } from "@/lib/catalog";
import { LeadForm } from "../components/LeadForm";
import ContactPrefillFields, { ContactTaskField } from "./ContactPrefillFields";
import { SITE_EMAIL, SITE_MAILTO } from "@/lib/site-contact";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";

export const metadata: Metadata = pageMetadata("/contacts/", {
  title: "Контакты BIO — официального дистрибьютора Sanremo в России",
  description:
    "Отдел продаж, сервис и запчасти Sanremo в России. Запрос конфигурации, коммерческое предложение для сети, сервисное обращение, заявка на дилерство.",
});

const FORMS = [
  { id: "quote", title: "Подбор и коммерческое предложение", who: "Отдел продаж BIO или дилер региона",
    fields: "результат подбора, модели, регион, формат, объём, срок запуска, контакты" },
  { id: "model", title: "Консультация по модели", who: "Продажи BIO или дилер",
    fields: "модель и версия, страница, регион, вопрос, контакты" },
  { id: "service", title: "Сервисное обращение", who: "Сервисная очередь",
    fields: "модель, серийный номер, город, симптом, фото или видео, дилер" },
  { id: "part", title: "Запрос запчасти", who: "Отдел запчастей BIO или дилер",
    fields: "артикул, модель, серийный номер, количество, доставка, контакты" },
  { id: "dealer", title: "Стать дилером", who: "Channel-менеджер",
    fields: "регион, компания, опыт, ресурсы, контакты" },
  { id: "event", title: "Регистрация на мероприятие", who: "Организатор",
    fields: "событие, участник, компания, город, согласия" },
];

export default function ContactsPage() {
  return (
    <>
      <Header />
      <Crumbs items={[{ href: "/", label: "Главная" }, { label: "Контакты" }]} />
      <main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", ...organizationSchema(), "@type": "LocalBusiness", "@id": absoluteUrl("/contacts/#location"), url: absoluteUrl("/contacts/"), parentOrganization: { "@id": absoluteUrl("/#organization") } }) }} />
        <section className="wrap" style={{ paddingBottom: 30 }}>
          <div className="sec-head">
            <div>
              <p className="eyebrow">Официальная поддержка Sanremo в России</p>
              <h1>Обсудим ваш проект</h1>
            </div>
            <div>
              <p className="lead" style={{ marginBottom: 12 }}>
                Расскажите о формате, меню и планируемой нагрузке. Команда BIO поможет выбрать
                версию, проверить наличие и связаться с подходящим дилером.
              </p>
            </div>
          </div>
        </section>

        
        <section className="wrap section-tight">
          <div className="grid g2 contacts-layout" style={{ alignItems: "start" }}>
            <div className="contacts-main" id="request" style={{ scrollMarginTop: 140 }}>
              <h2 style={{ marginBottom: 20 }}>Запросить предложение</h2>
              <LeadForm form="contacts" className="grid g2 contacts-form" style={{ alignItems: "start" }}>
                <label className="field"><span>Имя</span><input name="name" autoComplete="name" placeholder="Как к вам обращаться" required /></label>
                <label className="field"><span>Телефон или e-mail</span><input name="contact" autoCapitalize="none" placeholder="Для ответа" required /></label>
                <details className="lead-options">
                  <summary>Модель, город и срок запуска</summary>
                  <div className="grid g2">
                <ContactPrefillFields models={models.map((m) => ({ name: m.name }))} />
                <label className="field"><span>Срок запуска</span>
                  <select name="timeline" defaultValue="">
                    <option value="" disabled>Выберите срок</option>
                    <option>В течение месяца</option><option>1–3 месяца</option><option>Более 3 месяцев</option>
                  </select>
                </label>
                  </div>
                </details>
                <ContactTaskField />
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="small" style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <input name="consent" value="yes" type="checkbox" style={{ width: 18, minHeight: 18, marginTop: 3 }} required />
                    <span>Согласен на <a href="/privacy/">обработку персональных данных</a></span>
                  </label>
                  <label className="small" style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 8 }}>
                    <input name="newsletter" value="yes" type="checkbox" style={{ width: 18, minHeight: 18, marginTop: 3 }} />
                    <span>Хочу получать новости о продуктах и обучении (необязательно)</span>
                  </label>
                </div>
              </LeadForm>
            </div>

            <div className="contacts-info">
              <div className="card" style={{ marginBottom: 20 }}>
                <div className="card-body">
                  <span className="plaque" style={{ alignSelf: "flex-start" }}>Компания BIO</span>
                  <h3>Официальный дистрибьютор Sanremo в России</h3>
                  <p style={{ margin: 0 }}>
                    <b style={{ fontFamily: "var(--sans)", fontSize: 21 }}>
                      <a href="tel:+74953633801" style={{ textDecoration: "none" }}>8 (495) 363-38-01</a>
                    </b>
                  </p>
                  <p className="small" style={{ margin: 0 }}>
                    <a href={SITE_MAILTO}>{SITE_EMAIL}</a>
                  </p>
                  <p className="small" style={{ margin: 0 }}>
                    117630, Москва,<br />
                    ул. Обручева, 23с1<br />
                    БЦ «Геолог», 4 этаж
                  </p>
                  <h3 style={{ margin: "10px 0 0" }}>Дилеры по городам</h3>
                  <nav className="chips" aria-label="Дилеры по городам">
                    {["Москва", "Санкт-Петербург", "Екатеринбург", "Казань", "Новосибирск", "Самара", "Челябинск"]
                      .filter(city => dealers.some(entry => entry.city === city && entry.verified && entry.site && entry.address))
                      .map(city => <a className="chip" key={city} href={regionalDealerPath(city)}
                        style={{ display: "inline-flex", alignItems: "center", minHeight: 44, textDecoration: "none" }}>
                        {city}
                      </a>)}
                    <a className="link-arrow" href="/dealers/">Все города →</a>
                  </nav>
                </div>
              </div>

              <h3 style={{ marginBottom: 14 }}>Куда идут заявки</h3>
              <div className="table-scroll">
                <table className="data contact-routes">
                  <thead>
                    <tr><th>Форма</th><th>Маршрут</th></tr>
                  </thead>
                  <tbody>
                    {FORMS.map((f) => (
                      <tr key={f.id}>
                        <td>
                          <b style={{ fontFamily: "var(--sans)" }}>{f.title}</b>
                          <div className="tiny">{f.fields}</div>
                        </td>
                        <td className="tiny">{f.who}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      <SeoUpgradeBlock path="/contacts/" />
      </main>
      <Footer />
    </>
  );
}
