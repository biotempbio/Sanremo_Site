"use client";

import { useState } from "react";
import styles from "./OpeningList.module.css";

const items = [
  ["Условия аренды", "Согласуйте с собственником, где разрешено провести воду и слив, сверлить столешницу и менять электропроводку. Запишите, кто оплачивает работы."],
  ["Место на плане", "Отметьте габариты машины с опорами, расположение кофемолки и доступ для обслуживания. Проверьте путь от входа до стойки."],
  ["Вода и слив", "Вместе с монтажником отметьте подвод воды, запорный кран и место слива. Уточните, как меняется давление при одновременной работе оборудования."],
  ["Анализ воды", "Запишите точку отбора, дату, показатели и единицы измерения. Сравните результаты с требованиями к выбранной машине."],
  ["Водоподготовка", "После анализа согласуйте схему с сервисным специалистом. Проверьте, получится ли вынуть картридж, когда мебель и холодильник будут на месте."],
  ["Электропитание", "Передайте электрику данные с шильдика или из паспорта исполнения. Сверьте доступную мощность и питание с учётом остального оборудования."],
];

export function PremisesCheck() {
  const [checked,setChecked] = useState(items.map(()=>false));
  const pending = items.filter((_,i)=>!checked[i]);
  return <section id="premises-check" aria-labelledby="premises-check-title">
    <h2 id="premises-check-title">Что проверить в помещении до подписания договора аренды?</h2>
    <p>Возьмите на осмотр план помещения и паспорт конкретного исполнения кофемашины. Отмечайте только то, что удалось подтвердить с собственником и специалистами.</p>
    <div className={styles.list}>
      {items.map(([name,text],i)=><label key={name}>
        <input type="checkbox" checked={checked[i]} onChange={e=>setChecked(checked.map((v,j)=>i===j?e.target.checked:v))}/>
        <span><strong>{name}</strong>{text}</span>
      </label>)}
    </div>
    <div className={styles.foot}>
      <output aria-live="polite">{pending.length ? "Осталось проверить — "+pending.length : "Все пункты отмечены. Согласуйте монтажную смету."}</output>
      <button type="button" onClick={()=>setChecked(items.map(()=>false))}>Снять отметки</button>
    </div>
    <h3>Какие документы взять на осмотр</h3>
    <p>Сверьте артикул и число групп. Для разных поколений одной модели требования могут различаться.</p>
    <ul>
      <li>Zoe Competition — <a href="/documents/brochures/zoe-stainless-en.pdf#page=9">характеристики ZRC414</a> или <a href="/documents/zoe-competition/81003016-zoe-ru.pdf#page=25">подключения предыдущего исполнения</a>.</li>
      <li><a href="/documents/d8/81017010-en-ru-r0.pdf#page=84">Подключения D8, с. 84</a> и <a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf#page=94">D8 PRO, с. 94</a>.</li>
      <li><a href="/documents/cafe-racer/instruktsiya-cafe-racer.pdf#page=29">Подключение Café Racer, с. 29</a>.</li>
    </ul>
    <p>Неизвестные параметры уточните до заказа фильтра и работ. <a href="/choose/#counter-fit">Сравните машины по месту и питанию</a>, затем внесите согласованные суммы в <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">смету открытия</a>.</p>
  </section>;
}
