"use client";

import { useState } from "react";
import { counterMachines } from "@/lib/counter-machines";
import { RequestLink } from "../components/RequestLink";
import styles from "../components/ProjectPath.module.css";

const labels = ["Ширина участка, мм", "Глубина стойки, мм", "Место под кофемолку и инвентарь, мм"];

export function CounterPlan() {
  const [index, select] = useState(1);
  const [fields, update] = useState(["", "", ""]);
  const machine = counterMachines[index];
  const model = machine.slug === "you" ? "YOU" : "D8";
  const title = model + " · " + machine.title.toLowerCase();
  const valid = fields.every((v, i) => /^\d{1,5}$/.test(v) && (i === 2 || Number(v) > 0));
  const [width, depth, tools] = fields.map(Number);
  const dx = width - tools - machine.width;
  const dy = depth - machine.depth;
  const room = (n: number) => n < 0 ? "не хватает " + Math.abs(n) : "остаётся " + n;
  const result = valid ? `По ширине ${room(dx)} мм, по глубине ${room(dy)} мм.` : "";
  return <section id="counter" className={styles.calculator}>
    <h2>Сколько места займёт кофемашина на барной стойке</h2>
    <p>Измерьте свободный участок до мойки или витрины. Если кофемолка и инвентарь стоят отдельно, в последнем поле укажите 0.</p>
    <div className={styles.fields}>
      <label className="field">Кофемашина<select value={index} onChange={e => select(Number(e.target.value))}>
        {counterMachines.map((m,i) => <option key={m.groups} value={i}>{m.slug.toUpperCase()} · {m.title.toLowerCase()}</option>)}
      </select></label>
      {labels.map((label,i) => <label className="field" key={label}>{label}
        <input inputMode="numeric" maxLength={5} value={fields[i]} onChange={e => update(fields.map((v,j) => i === j ? e.target.value : v))} />
      </label>)}
    </div>
    <output aria-live="polite">Корпус {machine.width} × {machine.depth} мм. {result || (fields.includes("") ? "Введите три размера в миллиметрах." : "Укажите целые миллиметры. Ширина и глубина должны быть больше нуля.")}</output>
    <p>Расчёт учитывает только габариты корпуса и ширину соседнего оборудования. До заказа проверьте монтажные зазоры, место для холдеров, доступ к воде, сливу и питанию по схеме выбранной версии.</p>
    {valid && <RequestLink origin="counter" className="btn btn-solid" model={model} task={`Проверьте план стойки под Sanremo ${title}. Участок ${width} × ${depth} мм, под инвентарь и кофемолку отвожу ${tools} мм. ${result} Нужна схема подключений и подбор исполнения.`}>Проверить план с менеджером</RequestLink>}
    <p><a href="/cases/coffee-combo/">Три группы в Coffee Combo</a> · <a href="/products/#group-choice">Сравнить размеры и цены</a></p>
  </section>;
}
