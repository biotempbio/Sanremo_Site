"use client";

import { RequestLink } from "../components/RequestLink";
import { useState } from "react";
import { peakLoad, ownershipCost } from "@/lib/cafe-planning.mjs";
import { OpeningPrint } from "./OpeningPrint";
import { openingLease } from "../leasing/equipment-cost.mjs";
import styles from "./CafePlanning.module.css";
import { carryKey, openingList } from "@/lib/opening-list.mjs";
import list from "./OpeningList.module.css";

const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const rate = (n: number) => n > 0 && n < 0.01 ? "менее 0,01" : format.format(n);
const rub = (price: number) => format.format(price) + "\u00a0₽";
const peakExample = ["15", "12", "6"];
const costs = ["Фильтр и подключение воды", "Холодильник и инвентарь", "Стойка, электрика и слив", "Доставка, монтаж и запуск", "Зерно, молоко и упаковка", "Прочие расходы"];

function NumberFields({ labels, values, update, currency = false }: { currency?: boolean; labels: string[]; values: string[]; update: (next: string[]) => void }) {
  return <div className={styles.fields + (currency ? "" : " " + styles.peak)}>
    {labels.map((label, index) => <label key={label}>{label}
      <input type="text" inputMode="numeric" value={values[index]} placeholder={currency ? "Сумма, ₽" : undefined}
        onChange={event => update(values.map((old, i) => i === index ? event.target.value : old))} />
    </label>)}
  </div>;
}

export function PeakLoad() {
  const [values, setValues] = useState(peakExample);
  const result = peakLoad(values);
  return <section className={styles.panel} id="peak-load" aria-labelledby="peak-title">
    <h3 id="peak-title">Какой темп нужен в часы пик?</h3>
    <p>Вместо примера введите данные за самый загруженный отрезок смены. Считайте чашки, даже если в одном чеке их несколько. Включите только напитки на основе эспрессо.</p>
    <p>Выберите пример для часа пик или введите свои значения. В примерах за час готовят 20 % дневного объёма, из них 60 % — с молоком.</p>
    <div className={styles.actions}>{[50,100,200,300,500].map(day =>
      <button key={day} type="button" onClick={() => setValues(["60", String(day * 12 / 100), String(day * 8 / 100)])}>
        {day} чашек в день
      </button>)}</div>
    <NumberFields labels={["Интервал, минут", "С молоком, чашек", "Без молока, чашек"]} values={values} update={setValues} />
    <output aria-live="polite" aria-atomic="true">{result.error ?? <>
      Всего {result.total} · В среднем {rate(result.seconds!)} с на чашку
      <span>Чашек в час при таком темпе — {rate(result.hourly!)}. Доля напитков с молоком — {rate(result.milkShare!)} %.</span>
    </>}</output>
    <p>Это средний интервал между выдачами. Время пролива и число групп по нему определить нельзя. Для проверки воспроизведите заказы в том же порядке и засеките, сколько ждёт последний гость.</p>
    {!result.error && <RequestLink className="btn btn-solid" format="Кофейня"
      task={`Подбор под пиковую нагрузку. За ${Number(values[0])} мин — с молоком: ${Number(values[1])}, без молока: ${Number(values[2])}. Средний интервал выдачи — ${rate(result.seconds!)} с.`}>
      Обсудить подбор по расчёту
    </RequestLink>}
    <div className={styles.actions}><a href="/solutions/kofejnya/#cafe-fit">Сравнить модели для кофейни →</a>
      <button type="button" onClick={() => setValues(peakExample)}>Вернуть пример</button>
    </div>
  </section>;
}

type Machine = { model: string; code: string; label: string; href: string; price: number };
type KitItem = Machine & { free: number };
function kitLine(item: KitItem, quantity: number) {
  return `${item.label} (код ${item.code}) · ${quantity} шт. × ${rub(item.price)} = ${rub(quantity * item.price)}` +
    (quantity > item.free ? ". Уточнить срок поставки" : "");
}

export function OpeningBudget({ machines, grinders }: { machines: KitItem[]; grinders: KitItem[] }) {
  const [index, setIndex] = useState(0);
  const [grinderIndex, setGrinder] = useState(0);
  const [counts, setCounts] = useState(["1", "1"]);
  const [values, setValues] = useState(costs.map(() => ""));
  const defaults = ["now","now",...costs.map(()=>"now")];
  const [states,setStates] = useState(defaults);
  const [blocked,setBlocked] = useState(false);
  const [forLease,setForLease] = useState([true,true]);
  const selection = machines[index];
  const grinder = grinders[grinderIndex];
  if (!selection || !grinder) return <p id="opening-budget"><a href="/dealers/">Запросить стоимость комплекта у дилера →</a></p>;
  const result = openingList([selection.price,grinder.price],counts,values,states);
  const {valid, equipment, quantities:[units,mills]} = result;
  const lines = [units ? kitLine(selection, units) : "", mills ? kitLine(grinder,mills) : ""];
  const purchases = [selection,grinder].map((item,i)=>({
    code:item.code, price:item.price, quantity:result.quantities[i],
    label:(i===0?"Кофемашина · ":"Кофемолка · ")+item.label, include:forLease[i]
  }));
  const lease = valid ? openingLease(purchases) : null;
  const expensesNow = costs.flatMap((label,i)=>states[i+2]==="now" ? [{label,value:result.values[i]}] : []);
  const status = (i:number,name:string) =>
    <select aria-label={name+" · план"} name={"plan-"+i} value={states[i]}
      onChange={e=>setStates(states.map((v,j)=>j===i?e.target.value:v))}>
      <option value="now">К открытию</option>
      <option value="owned">Уже есть</option>
      <option value="later">Позже</option>
    </select>;
  function transfer() {
    if (!result.transfer) return;
    try {
      sessionStorage.setItem(carryKey,JSON.stringify({...result.transfer,code:selection.code}));
      window.location.assign("/guide/ekonomika-kofejni/#business-economics");
    } catch { setBlocked(true); }
  }
  return <section className={styles.panel} id="opening-budget" aria-labelledby="opening-title">
    <h3 id="opening-title">Калькулятор затрат на открытие кофейни</h3>
    <p>Выберите оснащение для одной или нескольких точек. Отметьте, что уже есть и что купите позже. В стартовую сумму войдут только строки «К открытию». Для двух сортов зерна можно предусмотреть отдельную кофемолку под каждый сорт.</p>
    <div className={styles.fields}>
      <label>Двухгруппная кофемашина
        <select value={index} onChange={event => setIndex(Number(event.target.value))}>
          {machines.map((item, i) => <option key={item.code} value={i}>{item.label}</option>)}
        </select>
      </label>
      <label>Кофемолка
        <select value={grinderIndex} onChange={event => setGrinder(Number(event.target.value))}>
          {grinders.map((item, i) => <option key={item.code} value={i}>{item.label}</option>)}
        </select>
      </label>
    </div>
    {["Кофемашины","Кофемолки"].map((name,i)=><div key={name} className={list.row}>
      <strong>{name}, шт.</strong>{status(i,name)}
      <input type="text" aria-label={name+", шт."} inputMode="numeric" disabled={states[i]!=="now"}
        value={states[i]==="now"?counts[i]:"0"} onChange={e=>setCounts(counts.map((v,j)=>i===j?e.target.value:v))}/>
    </div>)}
    {valid ? <>
      {units>0 && <p><a href={selection.href}>{lines[0]}</a></p>}
      {mills>0 && <p><a href={grinder.href}>{lines[1]}</a></p>}
      <div className={styles.equipment}>
        <strong>Оборудование — {rub(equipment)}</strong>
        {equipment>0 && <fieldset className={list.lease}>
          <legend>Что включить в расчёт лизинга?</legend>
          {purchases.map((item,i)=>item.quantity>0 && <label key={item.code}>
            <input type="checkbox" name={"include-lease-"+i} checked={item.include}
              onChange={e=>setForLease(forLease.map((v,j)=>i===j?e.target.checked:v))}/>
            {item.label} · {item.quantity} шт.
          </label>)}
          {lease ? <>
            <p role="status">Из стоимости оборудования выбрано <b>{rub(lease.total)}</b>. Эта сумма уже входит в смету.</p>
            <a className="btn" data-opening-lease="" href={lease.href}>
              {purchases.every(item=>item.include && item.quantity>0) ? "Рассчитать комплект в лизинг" : "Рассчитать лизинг выбранной позиции"}
            </a>
          </> : <p role="status">Для расчёта лизинга отметьте оборудование. Общая смета от этого не изменится.</p>}
          <p>Водоподготовка, монтаж и другие расходы остаются в смете. Условия для ИП и компаний определяет Аренза после рассмотрения заявки.</p>
        </fieldset>}
      </div>
    </> : <p role="alert">Укажите от 1 до 99 единиц закупаемого оборудования.</p>}
    <p>Введите разовые расходы в рублях. Если услуга уже включена в цену, укажите 0. Для неизвестной суммы оставьте поле пустым.</p>
    {costs.map((name,i)=><div key={name} className={list.row}>
      <strong>{name}</strong>{status(i+2,name)}
      <input aria-label={name+", ₽"} type="text" placeholder="Сумма, ₽" inputMode="numeric" disabled={states[i+2]!=="now"}
        value={states[i+2]==="now"?values[i]:"0"} onChange={e=>setValues(values.map((v,j)=>i===j?e.target.value:v))}/>
    </div>)}
    <output aria-live="polite" aria-atomic="true">{valid && (result.error ? "Введите суммы от 0 до 999 999 999 ₽ в целых рублях." : <>
      По заполненным статьям — {rub(result.total!)}
      <span>Из них дополнительные расходы — {rub(result.subtotal!)}. Без оценки осталось статей — {result.missing}.</span>
    </>)}</output>
    {valid && !result.error && (equipment>0 || expensesNow.length>0) && <OpeningPrint
      equipment={purchases.filter(item=>item.quantity>0)} expenses={expensesNow}
      subtotal={equipment} lease={lease?.total ?? 0} total={result.total}/>}
    {result.transfer ? <>
      <p>В расчёт окупаемости перейдут выбранная кофемашина, монтаж и остальные стартовые вложения. Стоимость машины будет учтена один раз.</p>
      <button type="button" className={`btn ${list.carry}`} onClick={transfer}>Перенести в расчёт окупаемости</button>
      {blocked && <p role="alert">Браузер не сохранил смету. Выберите {selection.label} в <a href="/guide/ekonomika-kofejni/#business-economics">расчёте окупаемости</a>. Монтаж — {rub(Number(result.transfer.installation))}, остальные вложения — {rub(Number(result.transfer.otherInvestment))}.</p>}
    </> : <p>{units!==1 ? "Расчёт окупаемости доступен для закупки одной кофемашины." :
        result.missing || result.error || !valid ? "Чтобы перенести смету в расчёт окупаемости, заполните все расходы к открытию." :
        "Сумма остальных вложений превышает лимит в 1 млрд ₽."}</p>}
    {valid && !result.error && equipment>0 && <RequestLink origin="budget" className="btn btn-solid" format="Кофейня" model={units?selection.model:grinder.model}
      task={[`Прошу коммерческое предложение на оборудование Sanremo и сроки поставки.`,
        ...lines.filter(Boolean),
        "Оборудование — " + rub(equipment) + ".",
        "Дополнительные расходы по моей оценке:",
        ...result.values.flatMap((v,i) => states[i+2]==="now" ? [costs[i] + " — " + (v ? rub(Number(v)) : "уточнить")] : []),
        "Смета по заполненным статьям — " + rub(result.total!) + ".",
      ].join("\n")}>
      Запросить предложение по смете
    </RequestLink>}
    <div className={styles.actions}><a href="/dealers/">Обсудить смету с дилером →</a>
      <button type="button" onClick={() => { setValues(costs.map(() => "")); setCounts(["1","1"]); setStates(defaults); setForLease([true,true]); setBlocked(false); }}>Очистить расходы</button>
    </div>
  </section>;
}

const expenses = [
  "Доставка и монтаж, ₽ разово", "Сервис и ремонт новой машины, ₽ в год",
  "Фильтры, чистка и электричество, ₽ в месяц",
  "Ремонт старой машины сейчас, ₽", "Все расходы старой машины после ремонта, ₽ в год",
];

export function Ownership({ machines }: { machines: Machine[] }) {
  const [index, choose] = useState(0);
  const [values, update] = useState(expenses.map(() => ""));
  const machine = machines[index];
  if (!machine) return <p id="ownership"><a href="/contacts/#request">Уточнить стоимость замены</a></p>;
  const result = ownershipCost(machine.price, values);
  const diff = result.difference;
  return <section className={styles.panel} id="ownership" aria-labelledby="cost-title">
    <h3 id="cost-title">Стоимость владения кофемашиной за три года</h3>
    <p>Сравните покупку новой машины с ремонтом действующей. Для старой машины учтите те же статьи за год, включая сервис, фильтры, чистку и электричество. Цену, которую уже заплатили за старую машину, в расчёт не включайте.</p>
    <label>Новая машина · две группы
      <select value={index} onChange={e => choose(Number(e.target.value))}>
        {machines.map((m,i) => <option key={m.code} value={i}>{m.label} · {rub(m.price)}</option>)}
      </select>
    </label>
    <p>Введите свои расходы. Если статья уже оплачена или включена в цену, укажите 0. Пустое поле означает, что сумма неизвестна.</p>
    <NumberFields labels={expenses} values={values} update={update} currency />
    <output aria-live="polite">{result.error ?? <>
      Новая машина за 36 месяцев — {rub(result.estimate!)}
      {result.missing ? <span>Промежуточная сумма. Осталось заполнить статей для новой машины — {result.missing}.</span>
        : <span>В среднем за месяц — {rub(result.estimate! / 36)}.</span>}
      {result.keep != null && <span>Действующая машина с ремонтом — {rub(result.keep)} за три года.</span>}
      {diff != null && <span>{diff === 0 ? "Расходы равны." : (diff > 0 ? "Ремонт и дальнейшая эксплуатация" : "Покупка и дальнейшая эксплуатация") + " дешевле на " + rub(Math.abs(diff)) + "."}</span>}
    </>}</output>
    <p>Расчёт по цене покупки без кредита, перепродажи и потерь от простоя. Для сравнения выберите машины, которые справятся с одинаковым потоком.</p>
    <div className={styles.actions}>
      <a href={machine.href}>Посмотреть {machine.label} →</a>
      <button type="button" onClick={() => update(expenses.map(() => ""))}>Очистить расходы</button>
    </div>
    {!result.error && <RequestLink className="btn btn-solid" model={machine.model}
      task={[`Рассматриваю замену на ${machine.label} (${machine.code}). Прошу уточнить стоимость и условия запуска.`,
        ...values.map((v,i) => v && expenses[i] + " — " + rub(Number(v))),
        "Новая машина за три года по заполненным статьям: " + rub(result.estimate!),
      ].filter(Boolean).join("\n")}>Обсудить замену кофемашины</RequestLink>}
  </section>;
}
