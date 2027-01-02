"use client";

import { initialGroup, preferred } from "../../catalogSelection.mjs";
import {executionModelName,isD8One,D8_ONE_INTRO} from "@/lib/product-execution.mjs";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { BomberContextLinks } from "@/app/components/BaristaAccessories";
import { ArenzaLeasingButton } from "@/app/components/ArenzaLeasingButton";
import { ProductPurchase } from "@/app/components/ProductPurchase";
import { BuyingTerms } from "@/app/components/BuyingTerms";
import { AddToCart } from "@/app/components/CartControls";
import SkuPhoto from "@/app/components/SkuPhoto";
import type { ImageVariants } from "@/lib/responsive-images";
import { LeadForm } from "@/app/components/LeadForm";
import { formatPrice, pluralize } from "@/lib/format";
import type { PickerSku } from "./ConfigPicker";

export type CardSku = Omit<PickerSku, "title" | "availability" | "description"> & { photo?: ImageVariants; stamp?: React.ReactNode };

function stock(item: CardSku) {
  if (item.free >= 3) return `В наличии · на складе ${item.free} шт`;
  return item.free > 0 ? "В наличии" : "Под заказ";
}
function benefitText(text: string) {
  const words = text.trim().split(/\s+/);
  if (words.length < 3) return <strong>{text}</strong>;
  const colon = words.findIndex((word, index) => index < 4 && word.endsWith(":"));
  const count = colon >= 1 ? colon + 1 : /^(и|или|с|для|по|в|на)$/i.test(words[2]) ? 2 : 3;
  return <><strong>{words.slice(0, count).join(" ")}</strong>{" "}{words.slice(count).join(" ")}</>;
}
function dimensions(size: NonNullable<CardSku["sizeNet"]>) {
  return [size.w, size.h, size.d].map(n => String(n).replace(".", ",")).join(" × ") + " мм";
}

function distinctSpecs(item: CardSku, architecture: string) {
  const seen = new Set<string>();
  const row = (name: string, value: string | null | undefined) => {
    if (!value) return null;
    const key = name.trim().toLocaleLowerCase("ru-RU");
    if (seen.has(key)) return null;
    seen.add(key);
    return [name, value] as const;
  };
  const groups = [
    { title: "Группы и бойлеры", rows: [row("Количество групп", item.groups ? String(item.groups) : null), row("Высота группы", item.groupHeight), row("Архитектура бойлеров", architecture), row("Общий объём бойлеров", item.boilerTotal ? `${item.boilerTotal}\u00a0л` : null)] },
    { title: "Управление и исполнение", rows: [row("Цвет", item.color), row("Исполнение", item.edition && item.edition !== "Base" ? item.edition : null), row("Опции", item.options.join(", "))] },
    { title: "Электрика", rows: [row("Мощность", item.power ? `${String(item.power).replace(".", ",")}\u00a0кВт` : null), row("Напряжение", item.voltage ? `${item.voltage}\u00a0В` : null)] },
    { title: "Габариты и вес", rows: [row("Габариты (Ш × В × Г)", item.sizeNet ? dimensions(item.sizeNet) : null), row("Масса нетто", item.weightNet ? `${String(item.weightNet).replace(".", ",")}\u00a0кг` : null)] },
  ];
  const other = extras(item).map((entry) => row(entry.name, entry.value)).filter(Boolean);
  if (other.length) groups.push({ title: "Дополнительные данные", rows: other });
  return groups.map((group) => ({ ...group, rows: group.rows.filter((entry): entry is readonly [string, string] => Boolean(entry)) })).filter((group) => group.rows.length);
}

// Secondary fields can repeat primary values or refer to a different group count.
function extras(item: CardSku) {
  return item.secondaryProps.filter(({ name, value }) => {
    if (name === "Кол-во групп" && item.groups) return false;
    if (value === "да" && item.options.includes(name)) return false;
    if (name === "Цвет" && item.color || name === "Посадка группы" && item.groupHeight) return false;
    if (name === "Напряжение, В" && item.voltage || name === "Мощность, кВт" && item.power) return false;
    if (/^Общий объем бойлеров/i.test(name) && item.boilerTotal) return false;
    if (name === "Объем бойлера, л" && value === item.boilerTotal) return false;
    return true;
  });
}

function ExecutionFacts({ item, current }: { item: CardSku; current: CardSku }) {
  // Common fields are already in the open specifications above the price table.
  const selected = extras(current);
  const different = extras(item).filter(({ name, value }) =>
    !selected.some(p => p.name === name && p.value === value)
  ).map(({ name, value }) => value === "да" ? name : name + " — " + value);
  const technical = [
    item.voltage && item.voltage + " В",
    item.power && String(item.power).replace(".", ",") + " кВт",
    item.boilerTotal && "Объём бойлеров " + item.boilerTotal + " л",
  ];
  const body = [item.sizeNet && dimensions(item.sizeNet), item.weightNet && String(item.weightNet).replace(".", ",") + " кг"];
  return <>{[technical, body, different].map((values, i) => values.some(Boolean) &&
    <small className="model-equipment" key={i}>{values.filter(Boolean).join(" · ")}</small>)}</>;
}

const workflow: Record<string, [string, string]> = {
  "d8-pro": ["Два сорта в одной смене", "Закрепите за каждой группой свой сорт и задайте температуру для его рецепта. Перед проливом бариста видит настройку на дисплее своей группы."],
  d8: ["Общий рецепт", "Температура групп настраивается вместе. Если для разных сортов нужно одновременно поддерживать разные температуры, сравните D8 с D8 PRO."],
  "cafe-racer": ["Работа за стойкой", "При выборе между двумя и тремя группами посчитайте, сколько порций эспрессо бариста готовят одновременно. Затем сравните мощность и оформление доступных версий."],
  "f18-sb": ["Один бойлер", "Для бара с одновременной работой с паром и эспрессо сравните эту версию с F18 MB. У MB кофейный и паровой контуры разделены."],
  "f18-mb": ["Эспрессо и молоко", "При длинной серии капучино бариста чередует пролив и работу с паром. В F18 MB за них отвечают отдельные контуры."],
  "zoe-compact": ["Две группы на небольшой стойке", "Разметьте на столе место для машины и кофемолки. Оставьте сбоку пространство для питчера и проверьте доступ к воде и сливу."],
  "zoe-competition": ["Проверка рецепта", "Электронное дозирование задаёт порцию, а таймер показывает время пролива. При смене зерна удобно сравнить результат с предыдущей чашкой."],
  "zoe-sed": ["Порция по кнопке", "Настройте дозирование под меню бара. Для напитков с ручной остановкой каждой порции сравните SED с полуавтоматической Zoe SAP."],
  "zoe-sap": ["Ручной пролив", "Бариста сам останавливает пролив для каждой чашки. Если для смены удобнее заранее задать объём порции, сравните SAP с Zoe SED."],
  you: ["Настройка профиля", "На одной группе можно последовательно сравнить два профиля экстракции. Для одновременного приготовления разных порций стоит рассмотреть машину с двумя группами."],
  opera: ["Сравнение рецептов", "Помпа в группе и профилирование помогают сравнивать экстракцию одного зерна при разных настройках. Для чистоты сравнения оставьте дозу и помол одинаковыми."],
};

export default function UnifiedProductCard({ skus, modelName, modelSlug, familyName, territory, architecture, venue, band }: {
  venue?: string; band?: string;
  skus: CardSku[]; modelName: string; modelSlug: string; familyName: string; territory: string; architecture: string;
}) {
  const groupsAvailable = useMemo(() => [...new Set(skus.map((item) => item.groups).filter((value): value is number => Boolean(value)))].sort(), [skus]);
  const defaultGroup = initialGroup(skus, modelSlug);
  const [group, setGroup] = useState<number | null>(defaultGroup);
  const pool = useMemo(() => skus.filter((item) => group === null || item.groups === group), [skus, group]);
  const [code, setCode] = useState(preferred(pool, modelSlug)?.code ?? "");
  const [heroVisible, setHeroVisible] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestedCode = params.get("sku");
    const requestedGroup = Number(params.get("groups"));
    const requestedColor = params.get("color")?.toLocaleLowerCase("ru-RU");
    const exact = requestedCode ? skus.find((item) => item.code === requestedCode || item.vendorCode === requestedCode) : undefined;
    const matched = exact ?? preferred(skus.filter((item) => (!requestedGroup || item.groups === requestedGroup) && (!requestedColor || item.color?.toLocaleLowerCase("ru-RU") === requestedColor)), modelSlug);
    if (matched && (requestedCode || requestedGroup || requestedColor)) { setGroup(matched.groups); setCode(matched.code); }
    const hero = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting));
    const form = new IntersectionObserver(([entry]) => setFormVisible(entry.isIntersecting), { rootMargin: "0px 0px 100px 0px" });
    if (heroRef.current) hero.observe(heroRef.current);
    if (formRef.current) form.observe(formRef.current);
    return () => { hero.disconnect(); form.disconnect(); };
  }, [skus, modelSlug]);
  const current = pool.find((item) => item.code === code) ?? pool[0];
  if (!current) return null;
  const label = (item: CardSku) => [item.color ?? item.edition ?? "Исполнение", item.edition && item.edition !== "Base" ? item.edition : null].filter((value, index, all) => value && all.indexOf(value) === index).join(" · ");
  const labels = [...new Set(pool.map(label))].map(name =>
    preferred(pool.filter(item => label(item) === name), modelSlug)!
  );
  const specs = distinctSpecs(current, architecture);
  const description = current.descriptionBlocks;
  const distinctDescription = description.filter((block) => block.type !== "paragraph" || block.text.trim() !== territory.trim());
  const descriptionLength = distinctDescription.map((block) => block.type === "list" ? block.items.join(" ") : block.text).join(" ").length;
  const title = `${executionModelName(modelSlug,modelName,current.groups)} · ${current.groups ?? "?"} ${pluralize(current.groups ?? 0, "группа", "группы", "групп")} · ${label(current)}`;
  const leasingHref = `/leasing/?model=${encodeURIComponent(title)}&sku=${encodeURIComponent(current.vendorCode ?? current.code)}#leasing-request`;
  const leasingItems = [{ id: current.vendorCode ?? current.code, name: `Sanremo ${title}`, quantity: 1, price: current.rrp > 0 ? current.rrp : undefined }];
  const price = current.rrp > 0 ? formatPrice(current.rrp) : "Цена по запросу";
  const status = stock(current);
  const earlyBuyerAnswer = ["zoe-competition", "d8-pro", "cafe-racer"].includes(modelSlug);
  const stockedMinimum = ["zoe-competition", "cafe-racer"].includes(modelSlug) ? skus.filter(item => item.groups === 2 && item.free > 0 && item.rrp > 0).sort((a,b) => a.rrp - b.rrp || a.code.localeCompare(b.code))[0] : undefined;
  const change = (item: CardSku) => {
    setCode(item.code);
    const params = new URLSearchParams(location.search); params.set("sku", item.code); params.set("groups", String(item.groups ?? ""));
    history.replaceState(null, "", `${location.pathname}?${params}`);
  };
  const [, advice] = isD8One(modelSlug, current.groups)
    ? ["Одна группа", "Проверьте, успеет ли бариста готовить заказы по очереди в час пик. Для параллельного пролива сравните D8 ONE с двухгруппной D8."]
    : workflow[modelSlug] ?? [modelName, territory];
  const article = current.vendorCode || current.code;
  const requestOffer = (item: CardSku) => {
    setGroup(item.groups);
    change(item);
    requestAnimationFrame(() => {
      formRef.current?.focus({ preventScroll: true });
      formRef.current?.scrollIntoView({ block: "start" });
    });
  };
  return <div className="unified-product">
    <section className="unified-product-hero" ref={heroRef} id="product-overview">
      <div className="unified-product-gallery"><SkuPhoto entry={current.photo} src={current.image} alt={current.imageExact ? `Sanremo ${title} · ${article}` : `Sanremo ${modelName} — фото модели`} groups={current.groups} color={current.colorHex} width={current.imageWidth} height={current.imageHeight} eager priority label={current.imageCaption ?? (current.imageExact ? title : "Фото этого исполнения скоро добавим")} /></div>
      <div className="unified-product-summary"><p className="eyebrow">{familyName} · {architecture}</p>{modelSlug === "d8" || modelSlug === "d8-pro" ? (
        <>
          <h1>Кофемашина Sanremo {executionModelName(modelSlug, modelName, current.groups)}</h1>
          <p className="small" aria-live="polite">{current.groups} {pluralize(current.groups ?? 0, "группа", "группы", "групп")} · {label(current)}</p>
        </>
      ) : <h1>Sanremo {title}</h1>}
        <ProductPurchase stamp={current.stamp} code={current.rrp > 0 ? current.code : undefined} price={price} status={status} article={current.vendorCode ?? current.code} request="#product-request" />
        {stockedMinimum && <p className="core-offer-context" id="core-stocked-minimum">Двухгрупповые исполнения в наличии от <strong>{formatPrice(stockedMinimum.rrp)}</strong> · {label(stockedMinimum)} · <a href={`?sku=${encodeURIComponent(stockedMinimum.code)}&groups=2`}>{stockedMinimum.vendorCode || stockedMinimum.code}</a>. Выше указана цена выбранного исполнения.</p>}
        {modelSlug === "zoe-competition" && current.boilerTotal && <p className="core-offer-context" id="selected-boiler-volume">Бойлер выбранного артикула {article} — {current.boilerTotal} л. <a href="#zoe-boilers">Сравнить поколения 7 и 9 л</a>.</p>}
        {earlyBuyerAnswer && <p className="unified-product-lead">{territory}</p>}
        {groupsAvailable.length > 1 && <div className="unified-product-choice"><h2>Количество групп</h2><div>{groupsAvailable.map((value) => <button type="button" key={value} aria-pressed={group === value} onClick={() => { const next = preferred(skus.filter((item) => item.groups === value), modelSlug); setGroup(value); if (next) change(next); }}>{value} {pluralize(value, "группа", "группы", "групп")}</button>)}</div></div>}
        <div className="unified-product-choice"><h2>Исполнение и цвет</h2><div>{labels.map((item) => <button type="button" key={item.code} aria-pressed={label(item) === label(current)} onClick={() => change(item)}>{item.colorHex && <i className="swatch" style={{ background: item.colorHex }} aria-hidden="true" />}{label(item)}</button>)}</div></div>
        {pool.length > labels.length && <label className="shop-sku-choice"><span>Точное исполнение по артикулу</span><select value={current.code} onChange={event => {const item = pool.find(entry => entry.code === event.target.value); if (item) change(item);}}>{pool.map(item => <option key={item.code} value={item.code}>{label(item)} · {item.vendorCode || item.code} · {formatPrice(item.rrp)}</option>)}</select></label>}
        {!earlyBuyerAnswer && <p className="unified-product-lead"><strong>{isD8One(modelSlug,current.groups) ? D8_ONE_INTRO : territory}</strong></p>}
        <div className="unified-product-facts"><span>{groupsAvailable.join("/")} {pluralize(groupsAvailable.at(-1) ?? 0, "группа", "группы", "групп")}</span><span>{architecture}</span><span>{skus.length} {pluralize(skus.length, "исполнение", "исполнения", "исполнений")}</span></div>
        <div className="unified-product-actions"><a className="btn" href="/compare/">Сравнить</a><ArenzaLeasingButton className="btn" href={leasingHref} items={leasingItems}>Купить в лизинг</ArenzaLeasingButton></div>
      </div>
    </section>
    <BomberContextLinks placement="product" />
    <nav className="unified-product-nav" aria-label="Разделы карточки"><a href="#product-overview">Обзор</a><a href="#product-benefits">Преимущества</a><a href="#product-specs">Характеристики</a><a href="#product-availability">Наличие</a><a href="#product-service">Сервис</a></nav>
    {["zoe-competition", "cafe-racer", "d8", "d8-pro"].includes(modelSlug) && <BuyingTerms />}
    <section className="unified-product-benefits" id="product-benefits"><p className="eyebrow">Почему {modelName}</p><h2>Что важно в работе</h2><div className="unified-product-benefit-grid"><article id="product-audience"><span>01</span><h3>Кому подходит</h3>
        {isD8One(modelSlug, current.groups)
          ? <p>Небольшой кофейне или ресторанному бару с одной рабочей группой. {advice}</p>
          : <p>{venue || advice} {band && <>Пример нагрузки для подбора — {band}.</>}</p>}
      </article>
      <article><span>02</span><h3>Подключение</h3><p>{current.power || current.voltage
        ? `Для артикула ${article} — ${[current.power && String(current.power).replace(".", ",") + " кВт", current.voltage && current.voltage + " В"].filter(Boolean).join(", ")}. Сверьте эти параметры с электриком до монтажа.`
        : "Укажите в заявке доступное напряжение и выделенную мощность. Менеджер проверит подключение для выбранного артикула."}</p></article>
      <article><span>03</span><h3>{current.options.length ? "Оснащение" : "Выбор исполнения"}</h3>
        <p>{current.options.length ? `В исполнении ${article} — ${current.options.join(", ")}.` : `Выбрано исполнение «${label(current)}». Артикул ${article} попадёт в заявку автоматически.`}</p>
        <a className="model-quote-link" href="#product-availability">Цены и наличие</a></article></div></section>
    {distinctDescription.length > 0 && <section className={`unified-product-overview${descriptionLength < 280 ? " is-compact" : ""}`}><div><p className="eyebrow">Обзор исполнения</p><h2>{modelName}: описание и особенности</h2><div className="unified-product-prose">{distinctDescription.map((block, index) => block.type === "heading" ? <h3 key={index}>{block.text.replace(/:$/, "")}</h3> : block.type === "list" ? <ul key={index} className={block.items.length > 6 ? "unified-product-feature-list" : undefined}>{block.items.map((item, i) => <li key={i}>{benefitText(item)}</li>)}</ul> : <p key={index}>{block.text}</p>)}</div></div>{descriptionLength >= 280 && <aside><SkuPhoto entry={current.photo} src={current.image} alt={current.imageExact ? `Sanremo ${title} · ${article}` : `Sanremo ${modelName} — фото модели`} groups={current.groups} color={current.colorHex} width={current.imageWidth} height={current.imageHeight} /><h3>{title}</h3><strong>{price}</strong><p>{status}</p><AddToCart code={current.code} disabled={!(current.rrp > 0)} /><div><ArenzaLeasingButton href={leasingHref} items={leasingItems}>Лизинг Arenza</ArenzaLeasingButton><a href="/dealers/?filter=showroom">Шоурумы</a></div></aside>}</section>}
    <section className="unified-product-specs" id="product-specs"><p className="eyebrow">Технические данные</p><h2>Характеристики исполнения</h2><table><tbody>{specs.map((group) => <Fragment key={group.title}><tr className="unified-product-spec-group"><th colSpan={2} scope="colgroup">{group.title}</th></tr>{group.rows.map(([name, value]) => <tr key={`${group.title}-${name}`}><th scope="row">{name}</th><td>{value}</td></tr>)}</Fragment>)}</tbody></table></section>
    <section className="unified-product-availability" id="product-availability"><p className="eyebrow">Исполнения</p><h2>Цены и наличие Sanremo {modelName}</h2>
      {skus.length > 1 && <p className="small">GR — число групп. Габариты — ширина × высота × глубина.</p>}<div className="table-scroll"><table className="data"><thead><tr><th>Артикул</th><th>Исполнение</th><th>Группы</th><th className="num">Цена</th><th>Наличие</th><th>Заявка</th></tr></thead><tbody>{skus.map((item) => <tr key={item.code} data-execution={item.code}><td className="sku">{item.vendorCode ?? item.code}</td><td>{isD8One(modelSlug, item.groups) && "D8 ONE · "}{label(item)}{item.options.length > 0 && <small className="model-equipment">{item.options.join(" · ")}</small>}
        {skus.length > 1 && <ExecutionFacts item={item} current={current} />}
      </td><td>{item.groups ? <>{item.groups}GR{item.groupHeight && <small className="model-equipment">{item.groupHeight} группа</small>}</> : "—"}</td><td className="num">{item.rrp > 0 ? formatPrice(item.rrp) : "По запросу"}</td><td>{stock(item)}</td>
      <td><button type="button" className="model-quote-link" aria-label={`Запросить КП на ${item.vendorCode || item.code}`} onClick={() => requestOffer(item)}>Запросить КП</button></td></tr>)}</tbody></table></div><section className="unified-product-request" id="product-request" tabIndex={-1} ref={formRef}><div><p className="eyebrow">Запрос поставки</p><h2>Получить предложение на {title}</h2><p aria-live="polite"><strong>Артикул {article} · {price}</strong></p><p>Менеджер проверит наличие и цену выбранного исполнения. Для расчёта доставки укажите город.</p></div><LeadForm form="contacts" className="grid g2" submitLabel="Запросить предложение"><input type="hidden" name="model" value={title} /><input type="hidden" name="sku" value={article} /><label className="field"><span>Имя</span><input name="name" autoComplete="name" required /></label><label className="field"><span>Телефон или e-mail</span><input name="contact" autoCapitalize="none" required /></label><label className="field unified-product-wide"><span>Город доставки (необязательно)</span><input name="city" autoComplete="address-level2" maxLength={100} placeholder="Москва, Санкт-Петербург или другой город" /></label>
        <label className="field unified-product-wide"><span>Комментарий (необязательно)</span><textarea name="task" placeholder="Расскажите о вашей задаче" /></label><label className="small unified-product-wide unified-product-consent"><input type="checkbox" name="consent" value="yes" required /><span>Согласен на <a href="/privacy/">обработку персональных данных</a></span></label></LeadForm></section></section>
    <section className="unified-product-service" id="product-service"><a href="#model-care">Сервис и запчасти →</a><a href="/dealers/?filter=showroom">Посмотреть вживую — шоурумы →</a><a href="/products/x-one/">Подобрать кофемолку X-One →</a></section>
    {!heroVisible && !formVisible && <div className="unified-product-mobile-buybar"><span><strong>{price}</strong><small>{status}</small></span><a className="btn" href="#product-request">Запросить КП</a><AddToCart code={current.code} disabled={!(current.rrp > 0)} /></div>}
  </div>;
}
