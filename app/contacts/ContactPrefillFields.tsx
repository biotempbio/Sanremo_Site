"use client";

import { readRequest } from "../components/RequestLink";
import { useEffect, useState } from "react";

export default function ContactPrefillFields({ models }: { models: { name: string }[] }) {
  const [city, setCity] = useState("");
  const [format, setFormat] = useState("");
  const [model, setModel] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const draft = readRequest();
    if (draft?.city) setCity(draft.city);
    if (draft?.format) setFormat(draft.format);
    const requested = draft?.model || params.get("model") || "";
    if (models.some((item) => item.name === requested)) setModel(requested);
  }, [models]);

  return <>
                <label className="field"><span>Город или регион</span><input name="city" autoComplete="address-level2" value={city} onChange={event => setCity(event.target.value)} placeholder="Москва" /></label>
                <label className="field"><span>Формат</span>
                  <select name="format" value={format} onChange={event => setFormat(event.target.value)}>
                    <option value="" disabled>Выберите формат</option>
                    <option>Кофейня</option><option>Сеть</option><option>Ресторан / пекарня</option>
                    <option>Отель / фуд-корнер</option><option>Флагманская точка</option><option>Specialty</option><option>Обжарщик / лаборатория</option>
                  </select>
                </label>

    <label className="field"><span>Интересующая модель</span>
      <select name="model" value={model} onChange={(event) => setModel(event.target.value)}>
        <option value="">Ещё выбираю</option>
        {models.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
      </select>
    </label>
  </>;
}

export function ContactTaskField() {
  const [task, setTask] = useState("");
  useEffect(() => {
    const sku = new URLSearchParams(window.location.search).get("sku");
    const draft = readRequest();
    if (draft) setTask(draft.task);
    else if (sku) setTask(`Интересует версия, артикул ${sku}.`);
  }, []);
  return <label className="field" style={{ gridColumn: "1 / -1" }}>
    <span>Что вас интересует (необязательно)</span>
    <textarea rows={3} name="task" placeholder="Поток, меню, число бариста, ограничения площадки" value={task} onChange={(event) => setTask(event.target.value)} />
  </label>;
}
