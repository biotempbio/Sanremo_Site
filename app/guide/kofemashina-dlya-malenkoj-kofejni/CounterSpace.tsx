"use client";
import { useState } from "react";
import { RequestLink } from "../../components/RequestLink";
import styles from "./CounterSpace.module.css";

const labels = ["Длина участка стойки", "Ширина кофемашины", "Ширина кофемолки", "Рабочая зона и зазоры"];

type Example = { name: string; code: string; href: string; width: number; depth: number };

export default function CounterSpace({ examples }: { examples: Example[] }) {
  const [picked, setPicked] = useState<Example>();
  const [values, setValues] = useState(["", "", "", ""]);
  const numbers = values.map(Number);
  const invalid = values.some((v, i) => v !== "" && (!/^\d{1,5}$/.test(v) || (i < 3 && numbers[i] === 0)));
  const free = numbers[0] - numbers[1] - numbers[2] - numbers[3];
  const result = invalid ? "Введите целые миллиметры. Нулевым может быть только запас места."
    : values.includes("") ? "Заполните четыре поля для расчёта."
    : free < 0 ? `Не хватает ${-free} мм. Проверьте другой вариант размещения кофемолки.`
    : free === 0 ? "Свободного места по длине не осталось."
    : `Останется ${free} мм по длине стойки.`;

  return <section id="counter-space" className={styles.box} aria-labelledby="counter-heading">
    <h2 id="counter-heading">Поместятся ли кофемашина и кофемолка на стойке?</h2>
    <p>Измерьте прямой участок столешницы. Для установки в один ряд укажите ширину обоих приборов и суммарный запас для работы бариста и монтажных зазоров по инструкциям.</p>
    {examples.length > 0 && <div className={styles.examples}>
      <strong>Подставить ширину корпуса</strong>
      {examples.map(item => <button key={item.code} type="button" className="btn" aria-pressed={picked?.code === item.code} onClick={() => {
        setPicked(item);
        setValues(v => [v[0], String(item.width), v[2], v[3]]);
      }}>{item.name} · {item.width} мм</button>)}
    </div>}
    <div className={styles.grid}>{labels.map((label, i) =>
      <label key={label}>{label}, мм
        <input inputMode="numeric" autoComplete="off" value={values[i]} onChange={event => {
          const value = event.target.value;
          if (i === 1) setPicked(undefined);
          setValues(previous => previous.map((v, index) => index === i ? value : v));
        }} />
      </label>)}</div>
    <output>{result}</output>
    {picked && <p><a href={picked.href}>Sanremo {picked.name} — цена и наличие</a>. Глубина корпуса {picked.depth} мм.</p>}
    {!invalid && !values.includes("") && <RequestLink origin="counter" className="btn" task={[
      "Прошу проверить размещение оборудования для небольшой кофейни.",
      picked && `Рассматриваю Sanremo ${picked.name}, код ${picked.code}.`,
      `Стойка ${numbers[0]} мм, машина ${numbers[1]} мм, кофемолка ${numbers[2]} мм, рабочая зона и зазоры ${numbers[3]} мм.`,
      free < 0 && `Не хватает ${-free} мм. Предложите более компактный вариант.`,
    ].filter(Boolean).join(" ")}>Проверить размеры с менеджером</RequestLink>}
    <button className="link-arrow" type="button" onClick={() => {setPicked(undefined); setValues(["", "", "", ""]);}}>Сбросить расчёт</button>
    <p>Проверьте глубину отдельно. Откройте поддон, поверните паровой кран и убедитесь, что рядом остаётся место для питчера. Сверьте точки подключения со <a href="/documents/">схемой выбранной модели</a>.</p>
    <a href="/solutions/kofejnya/#cafe-fit">Сравнить кофемашины для небольшой кофейни →</a>
  </section>;
}
