"use client";

import { useState } from "react";
import { RequestLink } from "../components/RequestLink";
import styles from "./CounterFit.module.css";

type Machine = { name: string; width: number; depth: number };

function margin(mm: number) {
  const size = Math.abs(mm).toLocaleString("ru-RU");
  return mm === 0 ? "Впритык" : mm < 0 ? "Не хватает " + size + " мм" : "Остаётся " + size + " мм";
}

export function CounterFit({ machines }: { machines: Machine[] }) {
  const [width, setWidth] = useState("900");
  const [depth, setDepth] = useState("650");
  const valid = [width, depth].every(value => /^\d{1,5}$/.test(value) && Number(value) > 0);
  const shortlist = machines.filter(item => item.width <= Number(width) && item.depth <= Number(depth));
  const task = [
    "Помогите подобрать двухгруппную Sanremo. Сравниваю с " + machines[0].name + ".",
    "Свободное место на стойке (ширина × глубина) " + width + " × " + depth + " мм.",
    "В сравнении участвовали " + machines.slice(1).map(item => item.name).join(" и ") + ".",
    "Прошу проверить монтажные зазоры, подвод воды и слив, подготовить коммерческое предложение."
  ].join("\n");
  return <section className={styles.fit} aria-labelledby="counter-fit">
    <h2 id="counter-fit">Сколько места останется на стойке</h2>
    <p>Измерьте свободный участок без кофемолки и зоны выдачи. Введите свои размеры вместо примера.</p>
    <div className={styles.fields}>
      <label className="field"><span>Ширина, мм</span><input inputMode="numeric" value={width} maxLength={5} onChange={event => setWidth(event.target.value)} /></label>
      <label className="field"><span>Глубина, мм</span><input inputMode="numeric" value={depth} maxLength={5} onChange={event => setDepth(event.target.value)} /></label>
    </div>
    <div aria-live="polite" aria-atomic="true">
      {valid ? <table>
        <thead><tr><th scope="col">Модель</th><th scope="col">По ширине</th><th scope="col">По глубине</th></tr></thead>
        <tbody>{machines.map(item => <tr key={item.name}><th scope="row">{item.name}</th>
          <td>{margin(Number(width) - item.width)}</td><td>{margin(Number(depth) - item.depth)}</td></tr>)}</tbody>
      </table> : <p>Введите оба размера в целых миллиметрах больше нуля.</p>}
    </div>
    <p>Расчёт учитывает только корпус. Проверьте по монтажному чертежу расположение опор, зазоры для подключения и доступ к соединениям.</p>
    {valid && <RequestLink origin="counter" className="btn btn-solid" task={task}>
      {shortlist.some(item => item !== machines[0]) ? "Проверить монтаж с менеджером" : "Подобрать более компактную машину"}
    </RequestLink>}
  </section>;
}
