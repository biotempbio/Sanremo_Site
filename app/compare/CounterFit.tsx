"use client";

import { useState } from "react";
import { RequestLink } from "../components/RequestLink";
import styles from "./CounterFit.module.css";

type Machine = { name: string; width: number; depth: number };

function margin(mm: number) {
  const size = Math.abs(mm).toLocaleString("ru-RU");
  return mm === 0 ? "Впритык" : mm < 0 ? "Не хватает " + size + " мм" : "Остаётся " + size + " мм";
}

export function CounterFit({ machines, compact }: { machines: Machine[]; compact?: Machine }) {
  const [version, setVersion] = useState("standard");
  const rival = compact && version === "compact" ? compact : machines[0];
  const alternatives = machines.slice(1);
  const [width, setWidth] = useState("900");
  const [depth, setDepth] = useState("650");
  const valid = [width, depth].every(value => /^\d{1,5}$/.test(value) && Number(value) > 0);
  const fits = alternatives.some(item => item.width <= Number(width) && item.depth <= Number(depth));
  const task = [
    "Помогите подобрать двухгруппную Sanremo. Сравниваю с " + rival.name + ".",
    "Свободное место на стойке (ширина × глубина) " + width + " × " + depth + " мм.",
    "В сравнении участвовали " + alternatives.map(item => item.name).join(" и ") + ".",
    ...(compact && !fits ? ["Проверьте также возможность установки Zoe Compact SAP на две группы."] : []),
    "Прошу проверить монтажные зазоры, подвод воды и слив, подготовить коммерческое предложение."
  ].join("\n");
  return <section className={styles.fit} aria-labelledby="counter-fit">
    <h2 id="counter-fit">Сколько места останется на стойке</h2>
    <p>Измерьте свободный участок без кофемолки и зоны выдачи. Введите свои размеры вместо примера.</p>
    {compact && <label className="field">
      <span>Исполнение для расчёта</span>
      <select value={version} onChange={event => setVersion(event.target.value)}>
        <option value="standard">{machines[0].name}</option>
        <option value="compact">{compact.name}</option>
      </select>
    </label>}
    <div className={styles.fields}>
      <label className="field"><span>Ширина, мм</span><input inputMode="numeric" value={width} maxLength={5} onChange={event => setWidth(event.target.value)} /></label>
      <label className="field"><span>Глубина, мм</span><input inputMode="numeric" value={depth} maxLength={5} onChange={event => setDepth(event.target.value)} /></label>
    </div>
    <div aria-live="polite" aria-atomic="true">
      {valid ? <table>
        <thead><tr><th scope="col">Модель</th><th scope="col">По ширине</th><th scope="col">По глубине</th></tr></thead>
        <tbody>{[rival, ...alternatives].map(item => <tr key={item.name}><th scope="row">{item.name}</th>
          <td>{margin(Number(width) - item.width)}</td><td>{margin(Number(depth) - item.depth)}</td></tr>)}</tbody>
      </table> : <p>Введите оба размера в целых миллиметрах больше нуля.</p>}
    </div>
    <p>Расчёт учитывает только корпус. Проверьте по монтажному чертежу расположение опор, зазоры для подключения и доступ к соединениям.</p>
    {compact && valid && !fits && <p>Для Zoe Competition и D8 места недостаточно. Рассмотрите <a href="/products/zoe/zoe-compact/">Zoe Compact SAP на две группы</a>. Менеджер сверит её размеры с вашей стойкой.</p>}
    {valid && <RequestLink origin="counter" className="btn btn-solid" task={task}>
      {fits ? "Проверить монтаж с менеджером" : "Подобрать более компактную машину"}
    </RequestLink>}
  </section>;
}
