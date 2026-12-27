"use client";

import { useState } from "react";
import { grinderSpace } from "@/lib/zoe-grinder-space.mjs";
import s from "./FamilyTrials.module.css";

const labels = [
  ["zoe-width", "Ширина стойки"],
  ["zoe-reserve", "Зазоры и запас"],
  ["zoe-grinder", "Ширина кофемолки"],
];

export default function ZoeGrinderSpace({ compact, competition }: { compact: string; competition: string }) {
  const [values, setValues] = useState(["1200", "100", "300"]);
  const rows = grinderSpace(values[0], values[1], values[2]);
  return <section id="zoe-grinder-space" className={`wrap section-tight ${s.block}`}>
    <h2>Сколько места останется под кофемолку рядом с Zoe?</h2>
    <p>Сравните два двухгрупповых исполнения. Укажите ширину свободного участка стойки. В запас включите все монтажные зазоры и место для работы руками. В примере 100 мм взяты для расчёта, точные зазоры уточните у монтажника.</p>
    <div className={s.measurements}>
      {labels.map(([name,label],index) => <label key={name}>
        {label}, мм
        <input type="text" inputMode="numeric" maxLength={5} name={name} value={values[index]}
          onChange={event => setValues(values.map((value,i) => i === index ? event.target.value : value))} />
      </label>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      {!rows ? <p role="status">Укажите целые миллиметры. Ширина стойки должна быть больше запаса, а ширина кофемолки — больше нуля.</p> :
        rows.map(({model, body, space, balance, total, margin, mill}) => {
          const isCompact = model === "compact";
          const title = isCompact ? "Zoe Compact" : "Zoe Competition Tall";
          return <div className={s.placement} key={model}>
            <a href={isCompact ? compact : competition}>{title} · {body} мм</a>
            <div>
              <div className={s.measureBar} aria-hidden="true">
                <span style={{width: Math.min(body,total-margin) * 100 / total + "%"}} />
                <span style={{width: Math.max(0,Math.min(space,mill)) * 100 / total + "%"}} />
                <span style={{width: margin * 100 / total + "%"}} />
              </div>
              <div className={s.measureText}>
                {space < 0 ? <strong>Для корпуса не хватает {Math.abs(space)} мм</strong> :
                  <><strong>Под кофемолку остаётся {space} мм</strong>
                    <span>{balance < 0 ? `Не хватает ${-balance} мм` : balance === 0 ? "Места впритык" : `Свободно ещё ${balance} мм`}</span></>}
              </div>
            </div>
          </div>;
        })}
    </div>
    {rows && <div className={s.legend}><span>Кофемашина</span><span>Кофемолка в пределах стойки</span><span>Зазоры и запас</span></div>}
    <p>Для кофе с собой проверьте высоту стакана вместе с весами и подставкой. У Competition Tall просвет 149 мм. У Compact сверьте его на выбранной машине.</p>
    <a href="#zoe-cup-fit">Проверить высоту стакана</a>
  </section>;
}
