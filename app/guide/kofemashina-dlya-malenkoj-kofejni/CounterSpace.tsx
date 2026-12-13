"use client";
import { useState } from "react";
import styles from "./CounterSpace.module.css";

const labels = ["Длина участка стойки", "Ширина кофемашины", "Ширина кофемолки", "Рабочая зона и зазоры"];

export default function CounterSpace() {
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
    <div className={styles.grid}>{labels.map((label, i) =>
      <label key={label}>{label}, мм
        <input inputMode="numeric" autoComplete="off" value={values[i]} onChange={event => {
          const value = event.target.value;
          setValues(previous => previous.map((v, index) => index === i ? value : v));
        }} />
      </label>)}</div>
    <output>{result}</output>
    <button className="link-arrow" type="button" onClick={() => setValues(["", "", "", ""])}>Сбросить расчёт</button>
    <p>Проверьте глубину отдельно. Откройте поддон, поверните паровой кран и убедитесь, что рядом остаётся место для питчера. Сверьте точки подключения со <a href="/documents/">схемой выбранной модели</a>.</p>
    <a href="/solutions/kofejnya/#cafe-fit">Сравнить кофемашины для небольшой кофейни →</a>
  </section>;
}
