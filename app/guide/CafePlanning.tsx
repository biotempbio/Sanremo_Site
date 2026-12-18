"use client";

import { RequestLink } from "../components/RequestLink";
import { useState } from "react";
import { peakLoad, openingBudget } from "@/lib/cafe-planning.mjs";
import styles from "./CafePlanning.module.css";

const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const rate = (n: number) => n > 0 && n < 0.01 ? "менее 0,01" : format.format(n);
const rub = (price: number) => format.format(price) + " ₽";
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
    <p>Для примера возьмём 20 % дневных заказов за час и 60 % напитков с молоком. При 200 чашках в день за этот час нужно выдать 40 чашек, то есть одну каждые 90 секунд.</p>
    <div className={styles.actions}>{[100,200,300].map(day =>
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
export function OpeningBudget({ machines, grinder }: { machines: Machine[]; grinder: number }) {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState(costs.map(() => ""));
  const selection = machines[index];
  if (!selection || !grinder) return <p id="opening-budget"><a href="/dealers/">Запросить стоимость комплекта у дилера →</a></p>;
  const result = openingBudget(selection.price, grinder, values);
  return <section className={styles.panel} id="opening-budget" aria-labelledby="opening-title">
    <h3 id="opening-title">Калькулятор затрат на открытие кофейни</h3>
    <label>Двухгруппная кофемашина
      <select value={index} onChange={event => setIndex(Number(event.target.value))}>
        {machines.map((item, i) => <option key={item.href} value={i}>{item.label}</option>)}
      </select>
    </label>
    <p><a href={selection.href}>{selection.label}</a> — {rub(selection.price)}. Кофемолка <a href="/products/x-one/">X-One</a> — от {rub(grinder)}.</p>
    <p>Добавьте суммы из своих предложений в рублях. Если услуга уже включена в стоимость оборудования, поставьте 0. Пока цена неизвестна, оставьте поле пустым.</p>
    <NumberFields currency labels={costs} values={values} update={setValues} />
    <output aria-live="polite" aria-atomic="true">{result.error ?? <>
      По заполненным статьям — от {rub(result.total!)}
      <span>Из них дополнительные расходы — {rub(result.subtotal!)}. Без оценки осталось статей — {result.missing}.</span>
    </>}</output>
    {!result.error && <RequestLink className="btn btn-solid" format="Кофейня" model={selection.model}
      task={[`Прошу рассчитать комплект: ${selection.label} (${selection.code}) и X-One.`,
        ...values.map((v,i) => v && costs[i] + ": " + rub(Number(v))),
        "Оценка по заполненным статьям от " + rub(result.total!) + ". Без оценки: " + result.missing,
      ].filter(Boolean).join("\n")}>
      Запросить предложение по смете
    </RequestLink>}
    <div className={styles.actions}><a href="/dealers/">Обсудить смету с дилером →</a>
      <button type="button" onClick={() => setValues(costs.map(() => ""))}>Очистить расходы</button>
    </div>
  </section>;
}
