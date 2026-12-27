"use client";

import { carryKey, readOpeningList } from "@/lib/opening-list.mjs";
import { useEffect, useState } from "react";
import { businessEconomics, investmentScenarios, compareOwnership } from "@/lib/business-economics.mjs";
import styles from "./BusinessEconomics.module.css";

export type EconomicsMachine = { slug:string; stocked:boolean; code: string; label: string; price: number; href: string };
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

const formats=[
 ["Кофе с собой","zoe-competition","Место выдачи и стаканы с крышками","Проверьте высоту стакана на весах."],
 ["Островок","zoe-competition","Холодильник, касса и модули островка","Проверьте габариты оборудования в сборе."],
 ["Кофейня с залом","zoe-competition","Посуда, мойка и мебель зала","При двух сортах добавьте второй помол."],
 ["Пекарня","d8","Витрина, выдача и упаковка","Проверьте одновременную выдачу кофе и выпечки."],
 ["Ресторан","d8-pro","Барная станция и второй помол","Два температурных режима полезны для разных рецептов."],
 ["Specialty-кофейня","cafe-racer","Второй помол, фильтр-бар и весы","Предусмотрите раздельную работу с зерном и молоком."]
] as const;
const emptyValues = Object.fromEntries(inputs.map(({ key }) => [key, ""]));
const learningExample: Record<string,string> = {cupsPerDay:"100",daysPerYear:"300",doseGrams:"18",beansPerKg:"1400",milkShare:"60",milkMl:"180",milkPerLiter:"100",lossPercent:"5",otherPerCup:"10",pricePerCup:"200",commissionPercent:"2",fixedPerMonth:"260000",machineKwhPerDay:"12",electricityPerKwh:"8",servicePerYear:"30000",installation:"20000",otherInvestment:"300000"};
const moneyFormatter = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const money = (value: number) => `${moneyFormatter.format(value)} ₽`;

const scenarioLabels = {
  downtime:"Рабочих дней без продаж при замене",
  resale:"Выручка от продажи прежней машины, ₽",
  workplace:"Вложения во второе рабочее место, ₽",
  extraDaily:"Дополнительных чашек в рабочий день",
  extraMonthly:"Дополнительные постоянные расходы в месяц, ₽",
  leaseTotal:"Сумма всех платежей по договору лизинга, включая аванс и выкуп, ₽",
};
const blankScenario = Object.fromEntries(Object.keys(scenarioLabels).map(k=>[k,"0"]));
export function BusinessEconomics({ machines }: { machines: EconomicsMachine[] }) {
  const options = machines.filter(machine => Number.isFinite(machine.price) && machine.price > 0);
  const [selected, setSelected] = useState(0);
  const [fields, setFields] = useState<Record<string, string>>(emptyValues);
  const [exampleStarted, setExampleStarted] = useState(false);
  const [extra,setExtra] = useState<Record<string,string>>(blankScenario);
  const [alternative,setAlternative]=useState(["",""]);
  const [format,setFormat]=useState(0);
  const [costs,setCosts]=useState(["","","",""]);
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    if (window.location.hash !== "#business-economics") return;
    try {
      const raw=sessionStorage.getItem(carryKey);
      if(!raw) return;
      sessionStorage.removeItem(carryKey);
      const available=machines.filter(m=>Number.isFinite(m.price)&&m.price>0);
      const carry=readOpeningList(raw,available.map(m=>m.code));
      if(!carry) {setNotice("Не удалось перенести смету. Выберите доступное исполнение и проверьте затраты.");return;}
      setSelected(carry.selected);
      setFormat(Math.max(0,formats.findIndex(([,slug])=>slug===available[carry.selected].slug)));
      setFields({...emptyValues,installation:carry.installation,otherInvestment:carry.otherInvestment});
      setNotice("Из сметы перенесены машина, монтаж и остальные вложения. Проверьте цену и заполните параметры работы кофейни ниже. Повторно вносить оснащение не требуется.");
    } catch { /* The calculator also works without browser storage. */ }
  },[machines]);
  const kit=formats[format];
  const kitMachine=options.findIndex(o=>o.slug===kit[1]);
  const kitValid=costs.every(c=>/^\d{1,9}$/.test(c)) && costs.reduce((a,b)=>a+Number(b),0)<=1e9;
  const kitAmount=costs.reduce((a,b)=>a+Number(b),0);
  const machine = options[selected] ?? options[0];
  const scenarios = investmentScenarios(machine?.price ?? 0,fields,extra);
  const result = businessEconomics(machine?.price ?? 0, fields);
  const versus="error" in result?null:compareOwnership(result.tco3,alternative[0],alternative[1]);
  return <section className={styles.panel} id="business-economics" aria-labelledby="business-economics-title">
    <h2 id="business-economics-title">Себестоимость чашки, окупаемость и стоимость владения кофемашиной</h2>
    <p>Выберите конкретную машину и введите показатели своей кофейни. Цена машины берётся из каталога, остальные суммы задаёте вы. Если конкретной статьи затрат нет, поставьте 0.</p>
    {notice && <p role="status"><strong>{notice}</strong></p>}
    <label className={styles.model}>Кофемашина
      <select value={selected} onChange={event => {setNotice("");setSelected(Number(event.target.value));}} disabled={!options.length}>
        {!options.length && <option value={0}>Нет модели с опубликованной ценой</option>}
        {options.map((item, index) => <option key={`${item.code}-${index}`} value={index}>{item.label} · {money(item.price)} · {item.code}</option>)}
      </select>
    </label>
    {machine && <p className={styles.machinePrice}>Цена в расчёте: <strong>{money(machine.price)}</strong>{machine.href && <> · <a href={machine.href}>К выбранному исполнению</a></>}</p>}
    <div id="launch-format" style={{scrollMarginTop:115}}>
      <h3>Сколько стоит открыть кофейню с выбранной машиной?</h3>
      <p>Выберите формат и впишите свои затраты в рублях. Если оборудование уже есть, укажите ноль. Монтаж и доставка учитываются отдельно в основном расчёте.</p>
      <label>Формат заведения<select name="launch-format" value={format} onChange={e=>{setFormat(Number(e.target.value));setCosts(old=>[old[0],old[1],"",old[3]])}}>
      {formats.map(([title],i)=><option value={i} key={title}>{title}</option>)}</select></label>
      <p>{kit[3]} {kitMachine>=0 && <>Для сравнения — {options[kitMachine].label} ({options[kitMachine].stocked?"в наличии":"под заказ"}).</>}</p>
      {kitMachine>=0 && kitMachine!==selected && <div className={styles.actions}><button type="button" onClick={()=>{setNotice("");setSelected(kitMachine)}}>Выбрать предложенную машину</button></div>}
      <div className={styles.fields}>{["Основная кофемолка","Водоподготовка и инвентарь",kit[2],"Прочие стартовые затраты"].map((name,i)=><label key={name}>{name}, ₽
      <input inputMode="numeric" name={"launch-"+i} value={costs[i]} onChange={e=>setCosts(costs.map((v,j)=>i===j?e.target.value.replace(/\s/g,""):v))}/></label>)}</div>
      <p role="status">{kitValid && machine ? <>Машина и оснащение без монтажа — <strong>{money(machine.price+kitAmount)}</strong>. Из них оснащение — {money(kitAmount)}.</>:"Укажите расходы по всем четырём статьям в целых рублях. Для уже купленного оборудования введите 0."}</p>
      <div className={styles.actions}><button type="button" disabled={!kitValid} onClick={()=>{setNotice("");setFields({...fields,otherInvestment:String(kitAmount)})}}>Заменить остальные стартовые вложения этой суммой</button></div>
      {kitValid && fields.otherInvestment===String(kitAmount)&&<p>Сумма оснащения учтена в расчёте ниже.</p>}
      <p>При смене формата проверьте расходы и перенесите сумму заново. <a href="/choose/#counter-fit">Проверить место на стойке</a></p>
    </div>
    <p>Учебный пример заменит поля основного расчёта. Если уже составили смету оснащения, перенесите её повторно.</p><div className={styles.actions}><button type="button" onClick={()=>{setNotice("");setFields(learningExample);setExtra(blankScenario);setExampleStarted(true);}}>Заполнить условный пример</button></div>
    <div className={styles.fields}>{inputs.map(({ key, label, unit, placeholder }) => <label key={key}>
      <span>{label}, {unit}</span>
      <input type="text" inputMode="decimal" value={fields[key]} placeholder={placeholder} onChange={event => setFields(current => ({ ...current, [key]: event.target.value }))} autoComplete="off" />
    </label>)}</div>
    <div className={styles.actions}><button type="button" onClick={() => {setCosts(["","","",""]);setFormat(0);setAlternative(["",""]);setNotice("");setFields(emptyValues);setExtra(blankScenario);setExampleStarted(false);}}>Очистить расчёт</button></div>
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
          <div><dt>Средние расходы в месяц с учётом переменных затрат</dt><dd>{money(result.operatingPerCup!*result.cupsPerYear!/12)}</dd></div>
          <div><dt>Расчётный денежный поток за месяц</dt><dd>{money(result.monthlyCash!)}</dd></div>
          <div><dt>Стартовые вложения</dt><dd>{money(result.investment!)}</dd></div>
          <div><dt>Простой срок окупаемости вложений</dt><dd>{result.paybackMonths == null ? "Не окупается при заданных параметрах" : `${moneyFormatter.format(result.paybackMonths)} мес.`}</dd></div>
          <div><dt>Владение кофемашиной за 3 года</dt><dd>{money(result.tco3!)}</dd></div>
          <div><dt>Владение кофемашиной за 5 лет</dt><dd>{money(result.tco5!)}</dd></div>
        </dl>
      </>}
    </output>
    <section id="investment-options" style={{scrollMarginTop:120}}>
      <h3>Сколько стоит кофемашина в расчёте на одну чашку?</h3>
      <p>Сравните четыре машины на одном объёме продаж за три года. В стоимость владения входят цена, монтаж, электричество и обслуживание. Для всех моделей применены одинаковые расходы из полей выше. Для индивидуального расчёта замените их своими значениями.</p>
      {"error" in result ? <a href="#business-economics">Заполнить параметры или выбрать пример</a> :
        <dl className={styles.metrics} data-comparison="tco">{options.map(item=>{
          const row = businessEconomics(item.price,fields);
          if ("error" in row) return null;
          return <div key={item.code}><dt><a href={item.href}>{item.label}</a></dt>
            <dd>{money(row.tco3!/(3*row.cupsPerYear!))} / чашка</dd><dt>Владение за 3 года</dt><dd>{money(row.tco3!)}</dd><dt>Вложения на старте</dt><dd>{money(row.investment!)}</dd><dt>Окупаемость</dt><dd>{row.paybackMonths==null?"Нет при заданной марже":moneyFormatter.format(row.paybackMonths)+" мес."}</dd></div>;
        })}</dl>}
      <div id="ownership-comparison" style={{scrollMarginTop:115}}>
        <h3>Что выгоднее за три года — оставить свою машину или купить новую?</h3>
        <p>Введите предстоящие расходы на действующую машину. Если она уже установлена и ремонт сейчас не нужен, укажите ноль в первом поле. Для сравнения с предложением другой марки внесите цену с монтажом. По обеим машинам используйте одинаковое число смен.</p>
        <div className={styles.fields}>{["Покупка и монтаж или разовый ремонт, ₽","Электричество и обслуживание за год, ₽"].map((label,i)=><label key={label}>{label}<input inputMode="decimal" name={"other-"+i} value={alternative[i]} onChange={e=>setAlternative(alternative.map((v,j)=>i===j?e.target.value.replace(/\s/g,""):v))}/></label>)}</div>
        <p role="status">{versus && !("error" in result)?<>За три года на выбранную Sanremo потребуется {money(result.tco3!)}, на альтернативу — {money(versus.total)}. <strong>{versus.difference===0?"Затраты одинаковы.":"На Sanremo потребуется "+(versus.difference>0?"больше":"меньше")+" на "+money(Math.abs(versus.difference))+"."}</strong></>:"Для сравнения заполните основной расчёт и обе суммы альтернативного варианта."}</p>
        <p>В сравнении учтены только оборудование, монтаж или разовый ремонт, электричество и обслуживание. Стоимость простоя и выручку от продажи старой машины можно оценить отдельно ниже.</p>
      </div>
      <h3>Что изменят простой, замена машины и второе место бариста?</h3>
      <p>Расчёты независимы. Укажите только интересующие параметры. Для лизинга возьмите полную сумму из предложения на то же исполнение без дополнительных услуг. Сравнение номинальных сумм не учитывает налоги и стоимость денег во времени.</p>
      <div className={styles.fields}>{Object.entries(scenarioLabels).map(([key,label])=><label key={key}>{label}
        <input inputMode="decimal" autoComplete="off" name={key} value={extra[key]} onChange={event=>setExtra({...extra,[key]:event.target.value})}/>
      </label>)}</div>
      {scenarios ? <div aria-live="polite" data-scenario="investment"><dl className={styles.metrics}>
        <div><dt>Потерянный маржинальный доход при полной остановке</dt><dd>{money(scenarios.lost)}</dd></div>
        <div><dt>Замена с монтажом и простоем за вычетом продажи старой машины</dt><dd>{money(scenarios.replacement)}</dd></div>
        <div><dt>Эффект второго рабочего места за месяц</dt><dd>{money(scenarios.monthly)}</dd></div>
        <div><dt>Окупаемость второго места</dt><dd>{scenarios.months!=null ? moneyFormatter.format(scenarios.months)+" мес." : scenarios.monthly<=0 ? "Нет прироста дохода" : "Введите вложения"}</dd></div>
        <div><dt>Платежи по лизингу минус цена покупки</dt><dd>{scenarios.leaseDelta==null ? "Введите сумму платежей" : money(scenarios.leaseDelta)}</dd></div>
      </dl>
      <h3>Если продажи изменятся на 20%</h3>
      <p>При неизменных затратах на чашку и постоянных расходах сравните простой срок окупаемости всех стартовых вложений.</p>
      <ul>{scenarios.sensitivity.map(({volume,months})=><li key={volume}>{moneyFormatter.format(volume)} чашек в год — {months==null?"не окупается":moneyFormatter.format(months)+" мес."}</li>)}</ul></div> :
        <p>Заполните основной расчёт выше. Укажите целое число дополнительных чашек и простой в пределах рабочих дней за год.</p>}
      <a href="/guide/kupit-lizing-ili-arenda-kofemashiny/">Сравнить покупку, лизинг и аренду</a>
    </section>
    <p className={styles.note}>Расчёт предполагает постоянные цены, объём продаж и затраты. Тариф и расход электричества вводите по своим счетам и замерам. В модели отдельно не рассчитываются налоги, НДС, финансирование, амортизация, инфляция и остаточная стоимость. Результат служит ориентиром для сметы и зависит от введённых данных.</p>
  </section>;
}
