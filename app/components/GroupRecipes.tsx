"use client";

import { useState } from "react";
import s from "./GroupRecipes.module.css";

// D8 PRO, руководство § 8.4 на с. 112. Это тренажёр рецепта, без подключения к машине.
const degrees = Array.from({ length: 9 }, (_, i) => 90 + i);

export function GroupRecipes() {
  const [left, setLeft] = useState(92);
  const [right, setRight] = useState(94);
  const delta = Math.abs(left - right);

  return <div id="recipe-settings" className={s.lab}>
    <h3>Два эспрессо одновременно</h3>
    <p>Пример для двух групп. Допустим, для основной смеси вы подобрали 92 °C, а для гостевого зерна 94 °C. Выберите температуры своих рецептов и проверьте, нужна ли раздельная настройка.</p>
    <div className={s.fields}>
      {[left, right].map((value, i) => <label key={i}>
        {i === 0 ? "Левая группа · основная смесь" : "Правая группа · гостевое зерно"}
        <select value={value} onChange={event => (i === 0 ? setLeft : setRight)(Number(event.target.value))}>
          {degrees.map(n => <option key={n} value={n}>{n} °C</option>)}
        </select>
      </label>)}
    </div>
    <p aria-live="polite" aria-atomic="true">{delta > 0
      ? <>Разница <strong>{delta} °C</strong>. На D8 PRO сохраните разные значения для левой и правой групп. Обе чашки можно готовить параллельно.</>
      : <>Обе группы работают при <strong>{left} °C</strong>. Для одинаковой температуры достаточно общей настройки. <a href="/products/d8/d8/">Посмотреть D8</a></>}
    </p>
    <details>
      <summary>Как задать температуру на D8 PRO</summary>
      <ol>
        <li>В техническом меню пользователя кнопками K1 и K2 найдите настройку температуры групп.</li>
        <li>Нажмите K5. На дисплее появится PROG. Установите значение кнопками K3 и K4, подтвердите кнопкой K5.</li>
        <li>Сверьте значения на дисплеях обеих групп. При разных рецептах не копируйте настройку на соседнюю группу.</li>
      </ol>
      <a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf#page=112">Руководство D8 PRO, раздел 8.4</a>
    </details>
  </div>;
}
