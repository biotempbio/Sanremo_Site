import { Diagnosis, DiagnosisProvider } from "./Diagnosis";
import ServiceTopic from "./ServiceTopic";
import { modelPartsPath, rows, rowsForModel } from "../parts/sections";
import { ServiceModel } from "./ServiceModel";
import styles from "./Service.module.css";
import { ARCHIVE_MODELS } from "@/lib/archive-models";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { dealerCities, models } from "@/lib/catalog";
import { LeadForm } from "../components/LeadForm";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";

export const metadata: Metadata = pageMetadata("/service/", {
  title: "Сервис Sanremo в России — монтаж, обслуживание, гарантия",
  description:
    "Сервис Sanremo в России: подготовка к подключению, порядок обращения по гарантии, обслуживание и запчасти. Найдите дилера или отправьте запрос в BIO.",
});

export default function ServicePage() {
  const cities = dealerCities();
  const options = [
    ...models.map(({ slug, name }) => ({ slug, name })),
    ...Object.entries(ARCHIVE_MODELS).map(([slug, { name }]) => ({ slug, name })),
  ];
  return (
    <>
      <Header active="/service" />
      <Crumbs items={[{ href: "/", label: "Главная" }, { label: "Сервис и запчасти" }]} />
      <main>
        <DiagnosisProvider>
        <section>
          <div className="module a">
            <div className="module-photo" style={{ minHeight: 380, background: "var(--petrol)", color: "white", display: "grid", placeItems: "center", padding: 48 }}>
              <div>
                <b className="num" style={{ display: "block", fontSize: "clamp(64px,10vw,150px)", lineHeight: .85 }}>{rows.filter(part => part.stock > 0).length}</b>
                <span style={{ display: "block", marginTop: 18, maxWidth: "20ch", fontSize: 18 }}>позиций ЗИП в наличии</span>
              </div>
            </div>
            <div className="module-copy">
              <p className="eyebrow">Ремонт и обслуживание</p>
              <h1>Сервис кофемашин Sanremo в России</h1>
              <span className="plaque plaque-lg">Запчасти, диагностика и монтаж</span>
              <p className="lead">
                Знаете артикул? Проверьте цену и наличие в каталоге. Если кофемашина требует ремонта,
                укажите модель и опишите неисправность в заявке. Для обращения по гарантии выберите
                продавца в <a href="/dealers/">списке дилеров</a> ({cities.length} городов).
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <a className="btn btn-amber" href="/parts/">Найти запчасть</a>
                <a className="btn" href="#diagnosis">Выбрать симптом</a>
                <a className="btn" href="#request">Сервисное обращение</a>
              </div>
            </div>
          </div>
        </section>

        
        <Diagnosis />

        <section className="section wrap service-parts-entry"><div><p className="eyebrow">Каталог запчастей</p><h2>Запчасти для кофемашин Sanremo</h2><p>Введите артикул или модель, чтобы увидеть совместимые детали и наличие.</p></div><form action="/parts/" method="get" role="search"><label htmlFor="service-parts-search">Артикул или модель</label><div><input id="service-parts-search" name="q" type="search" placeholder="Например, D8 или 10652058B" /><button className="btn btn-solid" type="submit">Найти</button></div><a href="/parts/">Весь каталог запчастей →</a></form></section>

        <section className="section wrap">
          <div className={styles.routes}>
            <div><h3>Течёт из-под рожка</h3><p>Для обращения укажите модель и место протечки. По схеме можно сверить <a href="/parts/uplotneniya/">уплотнения</a> и <a href="/parts/gruppa/">детали группы</a>.</p></div>
            <div><h3>Нужна замена панели</h3><p>Для <a href="/parts/korpus/">облицовки</a> важны цвет и сторона установки. Для <a href="/parts/elektronika/">клавиатуры и платы</a> укажите маркировку со схемы.</p></div>
            <div><h3>На схеме несколько позиций</h3><p>Запишите номера с рисунка. Проверьте, есть ли нужный <a href="/parts/prochee/">комплект или крепёж</a>. Для проверки совместимости укажите в запросе серийный номер.</p></div>
          </div>
          <p className="small">Для архивных моделей сверьте название на шильдике. У <a href="/products/verona/">Sanremo Verona</a> и <a href="/products/verona-rs/">Verona RS</a> разные страницы обслуживания. Для <a href="/products/capri/">Capri</a> доступен отдельный список запчастей.</p>
          <div className="sec-head">
            <div>
              <p className="eyebrow">Кто за что отвечает</p>
              <h2>Зоны ответственности</h2>
            </div>
            <p className="small" style={{ maxWidth: "54ch" }}>
              Так понятно, к кому обращаться с вопросами о поставке, монтаже и гарантии. Технический специалист BIO на связи с дилерами и сервисными партнёрами при сложных случаях.
            </p>
          </div>
          <div className="grid g3">
            {[
              ["Компания BIO", "Дистрибьютор", "Ассортимент и цены, склад в Москве, каталог запчастей, авторизация дилеров и сервисных партнёров, помощь в сложных случаях."],
              ["Авторизованный дилер", "Продажа и монтаж", "Продажа, подбор версии, демонстрация, доставка, монтаж и пусконаладка, приём гарантийных обращений."],
              ["Сервисный партнёр", "Обслуживание", "Плановое обслуживание по регламенту модели, диагностика и ремонт, замена узлов, работа с расходными материалами и водоподготовкой."],
            ].map(([who, role, what]) => (
              <div className="card" key={who}>
                <div className="card-body">
                  <span className="plaque plaque-gray" style={{ alignSelf: "flex-start" }}>{role}</span>
                  <h3>{who}</h3>
                  <p className="small" style={{ margin: 0 }}>{what}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="section bg-cream">
          <div className="wrap">
            <div className="sec-head">
              <div>
                <p className="eyebrow">До приезда инженера</p>
                <h2>Подготовка к монтажу</h2>
              </div>
              <p className="small" style={{ maxWidth: "54ch" }}>
                Большинство ранних отказов связано не с машиной, а с площадкой. Чек-лист проходят до
                поставки — это дешевле, чем переделывать.
              </p>
            </div>
            <div className="grid g4">
              {[
                ["Вода", "Анализ исходной воды, требуемая жёсткость, выбор системы фильтрации и график замены картриджей."],
                ["Электрика", "Выделенная линия, номинал автомата, напряжение и фазность под выбранную версию, заземление."],
                ["Слив и подвод", "Подвод холодной воды с запорной арматурой, слив с уклоном, доступ для обслуживания."],
                ["Пространство", "Ширина и глубина рабочей зоны, высота над машиной, вентиляция, место под кофемолки и рабочую поверхность."],
              ].map(([h, p]) => (
                <div key={h} style={{ borderTop: "2px solid var(--ink)", paddingTop: 14 }}>
                  <h3 style={{ marginBottom: 8 }}>{h}</h3>
                  <p className="small" style={{ margin: 0 }}>{p}</p>
                </div>
              ))}
            </div>
            <p><a className="link-arrow" href="/guide/novaya-ili-bu-kofemashina/">Ремонт или замена машины — как сравнить расходы</a></p>
            <p><a className="link-arrow" href="/guide/ezhednevnaya-chistka-sanremo-d8/">Как чистить Sanremo D8 и D8 PRO в конце смены →</a></p>
            <p><a className="link-arrow" href="/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny/">Что проверить перед выбором водоподготовки →</a></p>
          </div>
        </section>

        <section className="wrap section-tight">
          <h2>Подключение, настройка и уход</h2>
          <div className={styles.routes}>
            <div><h3>Уход за D8 и D8 PRO</h3>
              <p>Перед закрытием смены сверьте порядок очистки группы и паровой трубки с инструкцией своей машины.</p>
              <a href="/guide/ezhednevnaya-chistka-sanremo-d8/">Ежедневная чистка D8 и D8 PRO</a>
            </div>
            <div><h3>Подключение D8 и D8 PRO</h3>
              <p>Перед монтажом сверьте исполнение по шильдику. Для D8 схема подключения приведена на странице 84, для D8 PRO — на странице 94.</p>
              <a href="/documents/d8/81017010-en-ru-r0.pdf#page=84">Инструкция D8</a> · <a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf#page=94">Инструкция D8 PRO</a>
            </div>
            <div><h3>Настройка Opera и F18 SB</h3>
              <p>Для Opera откройте раздел настройки доз. Для F18 SB используйте руководство по программированию именно этой версии.</p>
              <a href="/documents/opera/opera.pdf#page=47">Дозировка Opera</a> · <a href="/documents/f18-sb/f18sb-elettronica-ru-12-2021.pdf#page=3">Программирование F18 SB</a>
            </div>
            <div><h3>Когда нужна декальцинация</h3>
              <p>Для оценки отложений специалисту нужны модель, история обслуживания и данные о воде. Укажите, какой фильтр установлен и когда меняли картридж.</p>
              <a href="#request">Запросить оценку обслуживания</a>
            </div>
          </div>
        </section>

        <section className="section wrap">
          <div className="sec-head">
            <div>
              <p className="eyebrow">Регламенты</p>
              <h2>Обслуживание по моделям</h2>
            </div>
            <p className="small" style={{ maxWidth: "54ch" }}>
              Откройте документы для своей модели и найдите номер детали на схеме.
              В каталоге можно сверить артикул, узнать цену и запросить проверку совместимости по серийному номеру.
            </p>
          </div>
          <div className={`table-scroll ${styles.models}`}>
            <table className="data">
              <thead>
                <tr>
                  <th>Модель</th>
                  <th>Документация</th>
                  <th className="num">Артикулов ЗИП</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {models.map((m) => (
                  <tr key={m.slug}>
                    <td><b style={{ fontFamily: "var(--sans)" }}>{m.name}</b></td>
                    <td className="tiny">
                      <a href={`/documents/?model=${m.slug}`}>Документы {m.name} →</a>
                    </td>
                    <td className="num">{rowsForModel(m.slug).length}</td>
                    <td><a className="link-arrow" href={modelPartsPath(m.slug)}>Запчасти модели →</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wrap section-tight" id="service-cost">
          <h2>Сколько стоит обслуживание профессиональной кофемашины</h2>
          <p className="lead">Для расчёта укажите город, модель, серийный номер и дату последнего обслуживания. Если машина остановилась, сообщите, какие группы работают и что показывает дисплей.</p>
          <div className="grid g3">
            <div><h3>Плановое обслуживание</h3><p>Попросите отдельно указать выезд, работу и расходные материалы. Уточните, входит ли замена фильтра воды в смету.</p></div>
            <div><h3>Ремонт</h3><p>Согласуйте стоимость диагностики и повторного выезда. Если известен номер детали, проверьте её цену в <a href="/parts/">каталоге запчастей</a>.</p></div>
            <div><h3>Замена машины</h3><p>К стоимости ремонта добавьте расходы на подменную машину и простой. Сравните итог с <a href="/prices/#machine-budget">ценой доступной модели</a> с учётом монтажа.</p></div>
          </div>
          <a className="btn" href="#request">Запросить расчёт обслуживания</a>
        </section>
        <section className="section bg-gray" id="request" style={{ scrollMarginTop: 90 }}>
          <div className={`wrap ${styles.request}`}>
            <div>
              <p className="eyebrow">Обращение</p>
              <h2>Сервисная заявка</h2>
              <p className="lead" style={{ marginTop: 14 }}>
                Выберите задачу и укажите, как с вами связаться.
                Серийный номер находится на шильдике под поддоном или на задней панели.
              </p>
              <ul className="small" style={{ paddingLeft: 18 }}>
                <li>Заявку получит сервисная команда BIO или дилер вашего региона.</li>
                <li>Подготовьте фото шильдика и видео неисправности на случай, если специалист попросит их при обращении.</li>
                <li>Гарантийные обращения принимаются через дилера, продавшего оборудование.</li>
              </ul>
            </div>
            <LeadForm form="service" className="grid g2" style={{ alignItems: "start" }}>
              <label htmlFor="service-model" className="field"><span>Модель</span>
                <ServiceModel options={options} />
              </label>
              <label className="field"><span>Серийный номер</span><input name="serial" placeholder="например 24-08-13-N34C" /></label>
              <label className="field"><span>Город</span><input name="city" placeholder="Москва" /></label>
              <label className="field"><span>Телефон или e-mail</span><input name="contact" autoCapitalize="none" placeholder="телефон или e-mail" required /></label>
              <ServiceTopic />
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="small" style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <input name="consent" value="yes" type="checkbox" style={{ width: 18, minHeight: 18, marginTop: 3 }} required />
                  <span>Согласен на <a href="/privacy/">обработку персональных данных</a> для рассмотрения обращения</span>
                </label>
              </div>
            </LeadForm>
          </div>
        </section>
      <SeoUpgradeBlock path="/service/" />
        </DiagnosisProvider>
      </main>
      <Footer />
    </>
  );
}
