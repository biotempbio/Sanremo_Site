import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import DealersClient from "./DealersClient";
import { dealers, dealerCities } from "@/lib/catalog";
import { isOfficialShowroom } from "@/lib/showrooms";

export const metadata: Metadata = pageMetadata("/dealers/", {
  title: "Где купить Sanremo — дилеры, шоурумы и сервис по России",
  description:
    "Найдите официального дилера Sanremo в России по городу. Адреса партнёров, сайты и контакты для покупки кофемашины, консультации, монтажа и сервиса.",
});

export default function DealersPage() {
  const cities = dealerCities();

  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Дилерская сеть Sanremo в России",
    numberOfItems: dealers.length,
    itemListElement: dealers.map((d, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Organization",
        name: d.name,
        address: d.address ?? d.city ?? undefined,
        url: d.site ?? undefined,
        telephone: d.phone,
        email: d.email,
        contactPoint: d.contacts?.length ? d.contacts.map((contact) => ({
          "@type": "ContactPoint", name: contact.name, telephone: contact.phone, email: contact.email, contactType: "sales",
        })) : undefined,
      },
    })),
  };

  return (
    <>
      <Header active="/dealers" />
      <Crumbs items={[{ href: "/", label: "Главная" }, { label: "Где купить" }]} />
      <main>
        <section className="wrap" style={{ paddingBottom: 30 }}>
          <div className="sec-head">
            <div>
              <p className="eyebrow">Дилерская сеть · {dealers.length} партнёров в {cities.length} городах</p>
              <h1 style={{ fontSize: "clamp(32px,3.6vw,56px)" }}>Где купить Sanremo</h1>
            </div>
            <div>
              <p className="lead" style={{ marginBottom: 12 }}>
                Найдите официального партнёра рядом: познакомьтесь с машиной вживую, получите
                консультацию по проекту, монтаж, запуск и дальнейшее обслуживание.
              </p>
            </div>
          </div>
        </section>

        <section className="wrap section-tight">
          <p className="dealer-city-shortcuts"><a href="/dealers/moskva/">Дилеры в Москве</a><a href="/dealers/sankt-peterburg/">Дилеры в Санкт-Петербурге</a></p>
          <DealersClient
            dealers={dealers.map((d) => ({ name: d.name, city: d.city, address: d.address, site: d.site, showroom: isOfficialShowroom(d), contacts: d.contacts, contactName: d.contactName, phone: d.phone, email: d.email }))}
            cities={cities}
          />
        </section>

        <section className="section bg-gray">
          <div className="wrap">
            <div className="grid g3">
              <div>
                <p className="eyebrow">Карта</p>
                <h3>Карта партнёров</h3>
                <p className="small">Выберите город в списке выше, чтобы найти ближайшего партнёра.</p>
              </div>
              <div>
                <p className="eyebrow">Поддержка проекта</p>
                <h3>От выбора до запуска</h3>
                <p className="small">
                  Партнёр поможет проверить инженерные условия, подобрать версию, подготовить
                  рабочую зону и организовать обучение команды.
                </p>
              </div>
              <div>
                <p className="eyebrow">Стать партнёром</p>
                <h3>Дилерам</h3>
                <p className="small">
                  Расскажите о регионе, опыте и сервисных возможностях компании. Команда BIO
                  познакомит с условиями партнёрства, обучением и поддержкой проектов.
                </p>
                <a className="btn btn-sm" href="/contacts/" style={{ marginTop: 8 }}>Стать дилером</a>
              </div>
            </div>
          </div>
        </section>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      </main>
      <Footer />
    </>
  );
}
