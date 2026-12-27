"use client";

import { useEffect, useRef, useState } from "react";
import { QuoteDownload } from "../components/QuoteDownload";
import { LeadForm } from "../components/LeadForm";
import type { LeasingModelOption } from "@/lib/leasing-options";
import { ARENZA_CALCULATOR_URL } from "@/lib/arenza-config";
import { formatPrice } from "@/lib/format";
import { ArenzaCalculator } from "./ArenzaCalculator";
import { budgetSelection, singleBudgetQuantity, leasePreferences, packageCost } from "./equipment-cost.mjs";
import styles from "./LeasingRequest.module.css";

type Props = {
  options: LeasingModelOption[];
  prices: Record<string, number>;
  machineCodes: Record<string, string>;
  examples: { slug: string; code: string; name: string; color: string }[];
};

export function LeasingRequest({ options, prices, machineCodes, examples }: Props) {
  const [modelSlug, setModelSlug] = useState("");
  const [variantValue, setVariantValue] = useState("");
  const [sku, setSku] = useState("");
  const [company, setCompany] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [grinderCode, setGrinderCode] = useState("");
  const [grinderCount, setGrinderCount] = useState("1");
  const [expiredKit, setExpiredKit] = useState(false);
  const [inn, setInn] = useState("");
  const [advance, setAdvance] = useState("");
  const [months, setMonths] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("grinder") || params.has("mills")) {
      const kit = budgetSelection(params, options);
      if (!kit) {
        setExpiredKit(true);
        return;
      }
      setGrinderCode(kit.grinder);
      setGrinderCount(kit.mills);
      setQuantity(kit.quantity);
    } else if (params.has("quantity")) {
      const count = singleBudgetQuantity(params, options);
      if (!count) {
        setExpiredKit(true);
        return;
      }
      setQuantity(count);
    }
    const requestedSku = params.get("sku") ?? "";
    const bySku = options.find((option) => option.variants.some((variant) => variant.codes.includes(requestedSku)));
    const requestedModel = (params.get("model") ?? "").toLocaleLowerCase("ru-RU");
    const byName = [...options].sort((a, b) => b.name.length - a.name.length)
      .find((option) => requestedModel === option.name.toLocaleLowerCase("ru-RU")
        || requestedModel.startsWith(`${option.name.toLocaleLowerCase("ru-RU")} ·`));
    const selected = bySku ?? byName;
    if (!selected) return;
    setModelSlug(selected.slug);
    const variant = selected.variants.find((item) => item.codes.includes(requestedSku));
    if (variant) {
      setVariantValue(variant.value);
      setSku(machineCodes[requestedSku] ?? requestedSku);
      // The completed subtotal above the request grows after hydration.
      if (window.location.hash === "#leasing-request") {
        const align = requestAnimationFrame(() => {
          if (window.location.hash === "#leasing-request") {
            document.getElementById("leasing-request")?.scrollIntoView({ behavior: "instant" });
          }
        });
        return () => cancelAnimationFrame(align);
      }
    }
  }, [options, machineCodes]);

  const selectedModel = options.find((option) => option.slug === modelSlug);
  const selectedVariant = selectedModel?.variants.find((variant) => variant.value === variantValue);
  const model = selectedModel && selectedVariant ? `${selectedModel.name} · ${selectedVariant.label}` : "";

  const unit = selectedVariant ? prices[sku] : undefined;
  const grinder = selectedModel && modelSlug !== "x-one" ? options.find(item => item.slug === "x-one") : undefined;
  const grinderVariants = grinder?.variants.flatMap(item => item.codes.map(value => ({
    value, label: item.codes.length > 1 ? item.label + " · " + value : item.label,
  })));
  const extra = grinderVariants?.find(item => item.value === grinderCode);
  const items = [
    { name: selectedModel?.name, code: sku, price: unit, quantity },
    ...(extra ? [{ name: `X-One ${extra.label}`, code: extra.value, price: prices[extra.value], quantity: grinderCount }] : []),
  ];
  const cost = packageCost(items);
  const wishes = cost.state === "ready" ? leasePreferences(cost.total, advance, months) : "";
  const kit = extra ? ` + X-One ${extra.label} (${extra.value}) × ${grinderCount} шт.` : "";
  const equipmentFields = useRef<HTMLDivElement>(null);
  // The calculator can fill a field after a failed submit in the mirrored form.
  useEffect(() => {
    equipmentFields.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("select, input")
      .forEach(field => field.setCustomValidity(""));
  }, [modelSlug, variantValue, quantity, grinderCode, grinderCount]);
  const fields = (inForm: boolean) => <>
    {expiredKit && <p className={styles.summary} role="alert">Комплект из сметы не найден. Выберите оборудование заново.</p>}
    <label className="field"><span>Модель</span><select value={modelSlug} onChange={(event) => { setExpiredKit(false); setModelSlug(event.target.value); if (["", "x-one"].includes(event.target.value)) { setGrinderCode(""); setGrinderCount("1"); } setVariantValue(""); setSku(""); }} required><option value="">Выберите модель</option>{options.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}</select></label>
    <label className="field"><span>Исполнение</span><select value={variantValue} onChange={(event) => { const value = event.target.value; setVariantValue(value); setSku(value); }} disabled={!selectedModel} required><option value="">Выберите исполнение</option>{selectedModel?.variants.map((variant) => <option key={variant.value} value={variant.value}>{variant.label}</option>)}</select></label>
    <label className="field"><span>Количество</span><input name={inForm ? "quantity" : undefined} type="text" inputMode="numeric" pattern="[1-9][0-9]{0,2}" title="Укажите от 1 до 999 единиц" value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></label>
    {grinderVariants && grinderVariants.length > 0 && <div className={styles.extra}>
      <label className="field"><span>Кофемолка для комплекта</span>
        <select value={grinderCode} onChange={event => {
          setGrinderCode(event.target.value);
          if (!event.target.value) setGrinderCount("1");
        }}>
          <option value="">Без кофемолки</option>
          {grinderVariants.map(item => <option key={item.value} value={item.value}>X-One {item.label}{prices[item.value] > 0 ? ` · ${formatPrice(prices[item.value])}` : ""}</option>)}
        </select>
      </label>
      {extra && <label className="field"><span>Кофемолок, шт.</span>
        <input type="text" inputMode="numeric" pattern="[1-9][0-9]{0,2}" required title="Укажите от 1 до 999 кофемолок" value={grinderCount} onChange={event => setGrinderCount(event.target.value)} />
      </label>}
    </div>}
    <div className={styles.summary} role="status" data-lease-total="">
      {cost.state === "quantity" ? "Укажите целое количество от 1 до 999."
        : !selectedVariant ? "Выберите модель и исполнение, чтобы узнать общую стоимость."
        : cost.state === "ready" ? <>
          {items.map(item => <span key={item.code}>{item.name} · Код {item.code} · {formatPrice(item.price)} × {item.quantity} шт.</span>)}
          <strong>Стоимость оборудования {formatPrice(cost.total)}</strong>
          <span>Монтаж и доставку уточните отдельно.</span>
          <div className={styles.preferences}>
            <label className="field"><span>Желаемый аванс, %</span>
              <input data-lease-advance="" type="text" inputMode="numeric" pattern="0|[1-9][0-9]?" title="Введите целое число от 0 до 99" placeholder="Необязательно" value={advance} onChange={event => setAdvance(event.target.value)} />
            </label>
            <label className="field"><span>Желаемый срок, мес.</span>
              <input data-lease-term="" type="text" inputMode="numeric" pattern="[1-9][0-9]{0,2}" title="Укажите срок в полных месяцах" placeholder="Необязательно" value={months} onChange={event => setMonths(event.target.value)} />
            </label>
          </div>
          {wishes && <b>{wishes}</b>}
          <span>Пожелания сохранятся в заявке. Аренза уточнит доступные условия после рассмотрения.</span>
          <div className={styles.actions}>
            {!inForm && <a className="btn btn-solid" href="#leasing-request">Запросить график платежей</a>}
            <QuoteDownload items={items.map(item => ({ code: item.code, expectedPrice: item.price, quantity: Number(item.quantity) }))} source="leasing" wishes={wishes} terms={{advance, months}} />
          </div>
        </> : "Укажите контакты в заявке, чтобы узнать цену этого исполнения."}
    </div>
  </>;

  return <>
    <section className={`wrap section-tight leasing-section ${styles.calculator}`} id="leasing-calculator">
      <div className="leasing-section-head">
        <p className="eyebrow">Предварительный расчёт</p>
        <h2>Сколько стоит оборудование</h2>
        <p>Выберите кофемашину. Если нужна кофемолка, добавьте X-One и укажите количество для каждой позиции. Состав и стоимость оборудования можно скачать в PDF без заполнения заявки. График платежей рассчитывается отдельно.</p>
      </div>
      {examples.length > 0 && <div className={styles.quick}>
        <h3>Выбрать двухгруппную машину для расчёта</h3>
        <div className={styles.rows}>
          {examples.map(example => <button key={example.code} type="button" aria-pressed={sku === example.code}
            data-lease-example={example.code} onClick={() => {
              const variant = options.find(o => o.slug === example.slug)?.variants.find(v => v.codes.includes(example.code));
              if (!variant) return;
              setExpiredKit(false);
              setModelSlug(example.slug);
              setVariantValue(variant.value);
              setSku(example.code);
            }}>
            <strong>{example.name}</strong>
            <span>{example.color && example.color + " · "}Код {example.code}</span>
            <b>{formatPrice(prices[example.code])}</b>
          </button>)}
        </div>
      </div>}
      <div className={styles.choice}>{fields(false)}</div>
      {ARENZA_CALCULATOR_URL && <>
        <div className="leasing-section-head">
          <h2>Расчёт платежа</h2>
          <p>Введите общую стоимость оборудования в калькулятор Арензы, укажите аванс и срок. При смене исполнения или количества обновите сумму в калькуляторе вручную.</p>
        </div>
        <ArenzaCalculator />
      </>}
      <div className={styles.route}>
        {cost.state !== "ready" && <a className="btn btn-solid" href="#leasing-request">Запросить условия</a>}
        <span>Для сравнения предложений запросите график платежей, уточните размер выкупа и входит ли аванс в общую сумму договора.</span>
      </div>
    </section>
    <section className="wrap section-tight leasing-section" id="leasing-request">
      <div className="leasing-section-head">
        <p className="eyebrow">Заявка на лизинг</p>
        <h2>Запросить условия для ИП или компании</h2>
        <p>Проверьте исполнение и количество. Менеджер уточнит детали для Арензы.</p>
      </div>
      <LeadForm form="contacts" className="leasing-form leasing-form-full" submitLabel="Отправить заявку">
        <input type="hidden" name="task" value={`Лизинг кофемашины Sanremo. Компания: ${company}; модель: ${model}; артикул: ${sku || "не указан"}; количество: ${quantity}${kit}; ${cost.state === "ready" ? "стоимость оборудования " + formatPrice(cost.total) + "; " : ""}${wishes ? wishes + "; " : ""}ИНН: ${inn || "не указан"}; комментарий: ${comment || "нет"}`} />
        <div ref={equipmentFields} className={styles.choice}>{fields(true)}</div>
        <label className="field"><span>Компания или ИП</span><input name="company" pattern=".*\S.*" value={company} onChange={(event) => setCompany(event.target.value)} autoComplete="organization" required /></label>
        <label className="field"><span>ИНН (необязательно)</span><input name="inn" value={inn} onChange={(event) => setInn(event.target.value.replace(/\D/g, "").slice(0, 12))} inputMode="numeric" pattern="(?:\d{10}|\d{12})?" title="Введите 10 или 12 цифр ИНН" /></label>
        <label className="field"><span>Контактное лицо</span><input name="name" pattern=".*\S.*" autoComplete="name" required /></label>
        <label className="field"><span>Телефон</span><input name="contact" type="tel" pattern="(?:[^0-9]*[0-9]){7,15}[^0-9]*" title="Введите телефон с кодом города или оператора" autoComplete="tel" required /></label>
        <label className="field"><span>E-mail</span><input name="email" type="email" autoComplete="email" required /></label>
        <input type="hidden" name="model" value={model + kit} />
        <label className="field leasing-comment"><span>Комментарий</span><textarea name="comment" rows={4} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Город установки, вопросы о выкупе или второй вариант расчёта" /></label>
        <label className="leasing-consent"><input type="checkbox" name="consent" value="yes" required /><span>Согласен на <a href="/privacy/">обработку персональных данных</a></span></label>
      </LeadForm>
    </section>
  </>;
}
