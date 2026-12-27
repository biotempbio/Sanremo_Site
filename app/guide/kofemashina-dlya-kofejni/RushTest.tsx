"use client";

import { useState } from "react";
import { rushTest } from "./rush-test.mjs";
import styles from "./RushTest.module.css";

const wave = [["4", "3"], ["12", "9"], ["4", "2"]];
const steady = [["7", "5"], ["7", "5"], ["6", "4"]];
const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const seconds = (value: number) => format.format(value) + " с";

export function RushTest() {
  const [cups, setCups] = useState(wave);
  const [staff, setStaff] = useState("2");
  const result = rushTest(cups, staff);
  return <section id="rush-test" className={styles.panel} aria-labelledby="rush-title">
    <h2 id="rush-title">Выдержит ли стойка утреннюю очередь?</h2>
    <p>Возьмите 15 минут из кассового отчёта и разделите их на три отрезка. Считайте все заказанные напитки на эспрессо, включая ещё не выданные. В последней колонке укажите, сколько из них с молоком.</p>
    <div className={styles.samples}>
      <button type="button" onClick={() => setCups(steady)}>20 чашек равномерно</button>
      <button type="button" onClick={() => setCups(wave)}>20 чашек с наплывом</button>
    </div>
    <div className={styles.grid}>
      <span>Минуты</span><span>Всего чашек</span><span>Из них с молоком</span>
      {cups.map((row, i) => {
        const range = `${5 * i}–${5 * (i + 1)}`;
        return <div className={styles.row} key={i}>
          <span>{range}</span>
          {row.map((value, column) => <input key={column} type="text" inputMode="numeric"
            aria-label={`${range} мин, ${column ? "из них с молоком" : "всего чашек"}`}
            value={value} onChange={event => {
              const next = event.currentTarget.value;
              setCups(previous => previous.map((pair, index) => i !== index ? pair : pair.map((old, j) => j === column ? next : old)));
            }} />)}
        </div>;
      })}
    </div>
    <label className={styles.staff}>Бариста за стойкой
      <select value={staff} onChange={event => setStaff(event.currentTarget.value)}>
        {[1,2,3,4,5,6,7,8,9].map(n => <option key={n}>{n}</option>)}
      </select>
    </label>
    <div aria-live="polite" aria-atomic="true" className={styles.result}>
      {"error" in result ? <p>{result.error}</p> : <>
        <strong>Всего чашек за 15 минут — {result.total}, из них с молоком — {result.milk}</strong>
        <div className={styles.metrics}>
          <div>Средний интервал<b>{seconds(result.interval)}</b></div>
          <div>В самые загруженные 5 минут<b>{seconds(result.peakInterval)}</b></div>
        </div>
        <p>{result.peakWindows.length === 3 ? "Поток ровный." : `Самая большая нагрузка приходится на ${result.peakWindows.join(" и ")} мин.`} В такой пятиминутке заказано чашек — {result.busiest}. У команды есть в среднем {seconds(result.staffSeconds)} рабочего времени на чашку, включая помол, уборку и выдачу.</p>
        <p>{result.milkInterval === null ? "В этой серии нет молочных напитков. Засеките время на помол и подготовку рожка." :
          `Наибольшее число молочных напитков за пять минут — ${result.peakMilk}. Чтобы успеть, нужно выдавать по одному в среднем за ${seconds(result.milkInterval)}. Замерьте время на взбивание и промывку трубки.`}</p>
        <p>{staff === "1" ? "Повторите серию в одиночку. Отметьте, где пришлось прервать приготовление, чтобы принять заказ." : "Разделите помол, пролив, молоко и выдачу между бариста. Повторите серию, поменявшись ролями."}</p>
      </>}
    </div>
    <p>Расчёт показывает нужный ритм выдачи. Производительность машины проверьте на <a href="#shift-acceptance">пробной смене</a>. Если оба рожка готовы к одновременному проливу, <a href="/guide/dvuhgruppnaya-kofemashina/#two-group-selection">сравните машины с двумя группами</a>.</p>
  </section>;
}
