"use client";

import { useState } from "react";
import { cupFit } from "@/lib/zoe-cup-fit.mjs";
import styles from "./FamilyTrials.module.css";

export default function ZoeCupFit() {
  const [values, setValues] = useState(["", "120", "20", "0"]);
  const gap = cupFit(values[0], values[1], values[2], values[3]);
  return <div>
    <div className={styles.inputs}>
      {["От решётки до носика", "Стакан", "Весы", "Подставка"].map((label, index) =>
        <label key={label}>{label}, мм
          <input type="text" inputMode="decimal" maxLength={5} placeholder={index === 0 ? "Ваш замер" : "мм"}
            value={values[index]} onChange={event => setValues(values.map((v, i) => i === index ? event.target.value : v))} />
        </label>
      )}
    </div>
    <p role="status" className={styles.result}>{gap === null
      ? "Введите просвет своей машины и размеры в миллиметрах. Если весов или подставки нет, поставьте 0."
      : gap > 0 ? "Останется " + gap.toLocaleString("ru-RU") + " мм. Проверьте, удобно ли вынимать стакан с напитком."
      : gap === 0 ? "Зазора нет. Выберите более низкий стакан или уменьшите высоту подставки."
      : "Не хватает " + Math.abs(gap).toLocaleString("ru-RU") + " мм даже без запаса для снятия стакана."}</p>
  </div>;
}
