"use client";

import { useState } from "react";
import { businessEconomics } from "@/lib/business-economics.mjs";
import styles from "./BusinessEconomics.module.css";

export type EconomicsMachine = { code: string; label: string; price: number; href: string };
const inputs = [
  { key: "cupsPerDay", label: "Продажи, чашек в день", unit: "шт.", placeholder: "100" },
  { key: "daysPerYear", label: "Рабочих дней в году", unit: "дней", placeholder: "300" },
  { key: "doseGrams", label: "Расход кофе на напиток", unit: "г", placeholder: "18" },
  { key: "beansPerKg", label: "Закупочная цена кофе", unit: "₽/кг", placeholder: "Ваша цена" },
  { key: "milkShare", label: "Доля напитков с молоком", unit: "%", placeholder: "60" },
  { key: "milkMl", label: "Молоко на молочный напиток", unit: "мл", placeholder: "200" },
  { key: "milkPerLiter", label: "Закупочная цена молока", unit: "₽/л", placeholder: "Ваша цена" },
  { key: "lossPercent", label: "Дополнительный расход зерна и молока сверх рецепта", unit: "%", placeholder: "По списаниям" },
  { key: "otherPerCup", label: "Прочие переменные расходы на чашку", unit: "₽", placeholder: "Упаковка, сиропы, вода" },
  { key: "pricePerCup", label: "Средняя цена продажи напитка", unit: "₽", placeholder: "Ваша цена" },
  { key: "commissionPercent", label: "Комиссия оплаты от цены продажи", unit: "%", placeholder: "По договору" },
  { key: "fixedPerMonth", label: "Прочие затраты на точку в месяц", unit: "₽", placeholder: "Аренда, зарплаты, прочее" },
  { key: "machineKwhPerDay", label: "Расход электроэнергии кофемашины за день", unit: "кВт·ч", placeholder: "По замеру" },
  { key: "electricityPerKwh", label: "Ваш тариф на электроэнергию", unit: "₽/кВт·ч", placeholder: "Из счёта" },
  { key: "servicePerYear", label: "Обслуживание и ремонт машины в год", unit: "₽", placeholder: "По смете" },
  { key: "installation", label: "Доставка и установка кофемашины", unit: "₽", placeholder: "По смете" },
  { key: "otherInvestment", label: "Остальные стартовые вложения", unit: "₽", placeholder: "Кофемолки, фильтры, помещение" },
] as const;

const emptyValues = Object.fromEntries(inputs.map(({ key }) => [key, ""]));
const learningExample: Record<string,string> = {cupsPerDay:"100",daysPerYear:"300",doseGrams:"18",beansPerKg:"1400",milkShare:"60",milkMl:"180",milkPerLiter:"100",lossPercent:"5",otherPerCup:"10",pricePerCup:"200",commissionPercent:"2",fixedPerMonth:"260000",machineKwhPerDay:"12",electricityPerKwh:"8",servicePerYear:"30000",installation:"20000",otherInvestment:"300000"};
const moneyFormatter = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const money = (value: number) => `${moneyFormatter.format(value)} ₽`;

export function BusinessEconomics({ machines }: { machines: EconomicsMachine[] }) {
  const options = machines.filter(machine => Number.isFinite(machine.price) && machine.price > 0);
  const [selected, setSelected] = useState(0);
  const [fields, setFields] = useState<Record<string, string>>(emptyValues);
  const [exampleStarted, setExampleStarted] = useState(false);
  const machine = options[selected] ?? options[0];
  const result = businessEconomics(machine?.price ?? 0, fields);
  return <section className={styles.panel} id="business-economics" aria-labelledby="business-economics-title">
    <h2 id="business-economics-title">Себестоимость чашки, окупаемость и стоимость владения кофемашиной</h2>
    <p>Выберите конкретную машину и введите показатели своей кофейни. Цена машины берётся из каталога, остальные суммы задаёте вы. Если конкретной статьи затрат нет, поставьте 0.</p>
    <label className={styles.model}>Кофемашина
      <select value={selected} onChange={event => setSelected(Number(event.target.value))} disabled={!options.length}>
        {!options.length && <option value={0}>Нет модели с опубликованной ценой</option>}
        {options.map((item, index) => <option key={`${item.code}-${index}`} value={index}>{item.label} · {money(item.price)} · {item.code}</option>)}
      </select>
    </label>
    {machine && <p className={styles.machinePrice}>Цена в расчёте: <strong>{money(machine.price)}</strong>{machine.href && <> · <a href={machine.href}>К выбранному исполнению</a></>}</p>}
    <p>Можно заполнить поля учебным примером и заменить все значения своими.</p><div className={styles.actions}><button type="button" onClick={()=>{setFields(learningExample);setExampleStarted(true);}}>Заполнить условный пример</button></div>
    <div className={styles.fields}>{inputs.map(({ key, label, unit, placeholder }) => <label key={key}>
      <span>{label}, {unit}</span>
      <input type="text" inputMode="decimal" value={fields[key]} placeholder={placeholder} onChange={event => setFields(current => ({ ...current, [key]: event.target.value }))} autoComplete="off" />
    </label>)}</div>
    <div className={styles.actions}><button type="button" onClick={() => {setFields(emptyValues);setExampleStarted(false);}}>Очистить расчёт</button></div>
    <output className={styles.results} aria-live="polite" aria-atomic="true">
      {"error" in result ? <p>{result.error}</p> : <>
        {exampleStarted && <p><strong>Условный пример.</strong> Замените учебные значения фактическими данными кофейни.</p>}
        <p>Число продаж в расчёте: <strong>{moneyFormatter.format(result.cupsPerYear)} чашек в год</strong></p>
        <dl className={styles.metrics}>
          <div><dt>Кофе, молоко и прочие переменные расходы на чашку</dt><dd>{money(result.ingredientPerCup!)}</dd></div>
          <div><dt>Комиссия оплаты на чашку</dt><dd>{money(result.commissionPerCup!)}</dd></div>
          <div><dt>Маржинальный доход чашки</dt><dd>{money(result.contributionPerCup!)}</dd></div>
          <div><dt>Точка безубыточности, чашек в рабочий день</dt><dd>{result.breakEvenDaily == null ? "Нет при данной марже" : moneyFormatter.format(result.breakEvenDaily)}</dd></div>
          <div><dt>Операционная себестоимость чашки</dt><dd>{money(result.operatingPerCup!)}</dd></div>
          <div><dt>Расходы на электричество кофемашины в год</dt><dd>{money(result.energyPerYear!)}</dd></div>
          <div><dt>Расчётный денежный поток за месяц</dt><dd>{money(result.monthlyCash!)}</dd></div>
          <div><dt>Стартовые вложения</dt><dd>{money(result.investment!)}</dd></div>
          <div><dt>Простой срок окупаемости вложений</dt><dd>{result.paybackMonths == null ? "Не окупается при заданных параметрах" : `${moneyFormatter.format(result.paybackMonths)} мес.`}</dd></div>
          <div><dt>Владение кофемашиной за 3 года</dt><dd>{money(result.tco3!)}</dd></div>
          <div><dt>Владение кофемашиной за 5 лет</dt><dd>{money(result.tco5!)}</dd></div>
        </dl>
      </>}
    </output>
    <p className={styles.note}>Расчёт предполагает постоянные цены, объём продаж и затраты. Тариф и расход электричества вводите по своим счетам и замерам. В модели отдельно не рассчитываются налоги, НДС, финансирование, амортизация, инфляция и остаточная стоимость. Результат служит ориентиром для сметы и зависит от введённых данных.</p>
  </section>;
}
