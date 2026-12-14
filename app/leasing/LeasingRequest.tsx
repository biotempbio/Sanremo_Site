"use client";

import { useEffect, useState } from "react";
import { LeadForm } from "../components/LeadForm";
import type { LeasingModelOption } from "@/lib/leasing-options";
import { ARENZA_CALCULATOR_URL } from "@/lib/arenza-config";
import { formatPrice } from "@/lib/format";
import { ArenzaCalculator } from "./ArenzaCalculator";
import { equipmentCost } from "./equipment-cost.mjs";
import styles from "./LeasingRequest.module.css";

export function LeasingRequest({ options, prices }: { options: LeasingModelOption[]; prices: Record<string, number> }) {
  const [modelSlug, setModelSlug] = useState("");
  const [variantValue, setVariantValue] = useState("");
  const [sku, setSku] = useState("");
  const [company, setCompany] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [inn, setInn] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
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
      setSku(requestedSku);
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
  }, [options]);

  const selectedModel = options.find((option) => option.slug === modelSlug);
  const selectedVariant = selectedModel?.variants.find((variant) => variant.value === variantValue);
  const model = selectedModel && selectedVariant ? `${selectedModel.name} · ${selectedVariant.label}` : "";

  const unit = selectedVariant ? prices[sku] : undefined;
  const cost = equipmentCost(unit, quantity);
  const fields = (inForm: boolean) => <>
    <label className="field"><span>Модель</span><select value={modelSlug} onChange={(event) => { setModelSlug(event.target.value); setVariantValue(""); setSku(""); }} required><option value="">Выберите модель</option>{options.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}</select></label>
    <label className="field"><span>Исполнение</span><select value={variantValue} onChange={(event) => { const value = event.target.value; setVariantValue(value); setSku(value); }} disabled={!selectedModel} required><option value="">Выберите исполнение</option>{selectedModel?.variants.map((variant) => <option key={variant.value} value={variant.value}>{variant.label}</option>)}</select></label>
    <label className="field"><span>Количество</span><input name={inForm ? "quantity" : undefined} type="text" inputMode="numeric" pattern="[1-9][0-9]{0,2}" title="Укажите от 1 до 999 единиц" value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></label>
    <div className={styles.summary} role="status" data-lease-total="">
      {cost.state === "quantity" ? "Укажите целое количество от 1 до 999."
        : !selectedVariant ? "Выберите модель и исполнение, чтобы узнать общую стоимость."
        : cost.state === "ready" ? <>
          <span>{formatPrice(unit)} × {quantity} шт. · Код {sku}</span>
          <strong>Стоимость оборудования {formatPrice(cost.total)}</strong>
          <span>Монтаж и доставку уточните отдельно.</span>
        </> : "Укажите контакты в заявке, чтобы узнать цену этого исполнения."}
    </div>
  </>;

  return <>
    <section className={`wrap section-tight leasing-section ${styles.calculator}`} id="leasing-calculator">
      <div className="leasing-section-head">
        <p className="eyebrow">Предварительный расчёт</p>
        <h2>Сколько стоит оборудование</h2>
        <p>Выбранная модель, исполнение и количество сохранятся в заявке.</p>
      </div>
      <div className={styles.choice}>{fields(false)}</div>
      {ARENZA_CALCULATOR_URL && <>
        <div className="leasing-section-head">
          <h2>Расчёт платежа</h2>
          <p>Введите общую стоимость оборудования в калькулятор Арензы, укажите аванс и срок. При смене исполнения или количества обновите сумму в калькуляторе вручную.</p>
        </div>
        <ArenzaCalculator />
      </>}
      <div className={styles.route}>
        <a className="btn btn-solid" href="#leasing-request">Запросить условия</a>
        <span>Для сравнения предложений запросите график платежей, уточните размер выкупа и входит ли аванс в общую сумму договора.</span>
      </div>
    </section>
    <section className="wrap section-tight leasing-section" id="leasing-request">
      <div className="leasing-section-head">
        <p className="eyebrow">Заявка на лизинг</p>
        <h2>Получить условия для вашей компании</h2>
        <p>Проверьте исполнение и количество. Желаемый аванс и срок укажите в комментарии. Менеджер уточнит детали для Арензы.</p>
      </div>
      <LeadForm form="contacts" className="leasing-form leasing-form-full" submitLabel="Отправить заявку">
        <input type="hidden" name="task" value={`Лизинг кофемашины Sanremo. Компания: ${company}; модель: ${model}; артикул: ${sku || "не указан"}; количество: ${quantity}; ИНН: ${inn || "не указан"}; комментарий: ${comment || "нет"}`} />
        {fields(true)}
        <label className="field"><span>Компания или ИП</span><input name="company" pattern=".*\S.*" value={company} onChange={(event) => setCompany(event.target.value)} autoComplete="organization" required /></label>
        <label className="field"><span>ИНН (необязательно)</span><input name="inn" value={inn} onChange={(event) => setInn(event.target.value.replace(/\D/g, "").slice(0, 12))} inputMode="numeric" pattern="(?:\d{10}|\d{12})?" title="Введите 10 или 12 цифр ИНН" /></label>
        <label className="field"><span>Контактное лицо</span><input name="name" pattern=".*\S.*" autoComplete="name" required /></label>
        <label className="field"><span>Телефон</span><input name="contact" type="tel" pattern="(?:[^0-9]*[0-9]){7,15}[^0-9]*" title="Введите телефон с кодом города или оператора" autoComplete="tel" required /></label>
        <label className="field"><span>E-mail</span><input name="email" type="email" autoComplete="email" required /></label>
        <input type="hidden" name="model" value={model} />
        <label className="field leasing-comment"><span>Комментарий</span><textarea name="comment" rows={4} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Город установки, желаемый аванс, срок и вопросы о выкупе" /></label>
        <label className="leasing-consent"><input type="checkbox" name="consent" value="yes" required /><span>Согласен на <a href="/privacy/">обработку персональных данных</a></span></label>
      </LeadForm>
    </section>
  </>;
}
