"use client";
import { useState } from "react";
import { RequestLink } from "../../components/RequestLink";
import css from "./PowerChoice.module.css";

type Option = { price: number; code: string; label: string; voltage: string; height: string; power: string; href: string; stocked: boolean };

export function PowerChoice({ options }: { options: Option[] }) {
  const [line, setLine] = useState("");
  const [height, setHeight] = useState("");
  const [code, setCode] = useState("");
  const [budget, setBudget] = useState("");
  const [inStock, setInStock] = useState(false);
  const budgetRub = Number(budget);
  const matches = options.filter(o => (!budget || o.price <= budgetRub) && (!inStock || o.stocked) && (!line || o.voltage.split("/").includes(line)) && (!height || o.height === height));
  const selected = matches.find(item => item.code === code) ?? matches[0];
  const requirement = [line && line + " В", height && height.toLowerCase() + " группа", budget && "до " + budgetRub.toLocaleString("ru-RU") + " ₽", inStock && "только в наличии"].filter(Boolean).join(", ");
  const task = [
    "Нужна двухгруппная кофемашина для бизнеса.",
    requirement && "Требования к исполнению — " + requirement + ".",
    selected && "Рассматриваю Sanremo " + selected.label + ", код " + selected.code + ".",
    "Прошу сверить питание, мощность и высоту чашки для выбранного исполнения, уточнить цену и срок поставки.",
  ].filter(Boolean).join("\n");
  return <section className={css.box} id="power-choice" aria-labelledby="power-title">
    <h2 id="power-title">Две группы на 220 или 380 В</h2>
    <p>Выберите напряжение на стойке и высоту группы. Для кофе с собой измерьте самый высокий стакан и уточните расстояние от носика рожка до поддона.</p>
    <div className={css.controls}>
      <label className="field"><span>Напряжение</span>
        <select value={line} onChange={e => { setLine(e.target.value); setCode(""); }}>
          <option value="">Любое</option>
          {[...new Set(options.flatMap(o => o.voltage.split("/")).filter(Boolean))].sort().map(v => <option key={v} value={v}>{v} В</option>)}
        </select>
      </label>
      <label className="field"><span>Высота группы</span>
        <select value={height} onChange={e => { setHeight(e.target.value); setCode(""); }}>
          <option value="">Любая</option>
          {[...new Set(options.map(o => o.height).filter(Boolean))].map(h => <option key={h}>{h}</option>)}
        </select>
      </label>
      <label className="field"><span>Бюджет на машину, ₽</span>
        <input type="text" inputMode="numeric" placeholder="Без ограничения" maxLength={12} value={budget} onChange={e => {
          setBudget(e.target.value.replace(/[^0-9]/g, "").slice(0,9));
          setCode("");
        }} />
      </label>
      <label className={css.stock}><input type="checkbox" checked={inStock} onChange={e => {setInStock(e.target.checked);setCode("");}} />Только в наличии</label>
    </div>
    {selected && <label className="field"><span>Исполнение</span>
      <select value={selected.code} onChange={e => setCode(e.target.value)}>
        {matches.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
      </select>
    </label>}
    <div role="status" className={css.summary}>
      {selected ? <>
        <span>Подходит по фильтрам · {matches.length}</span>
        <a href={selected.href}>Sanremo {selected.label}</a>
        <span>{[selected.voltage && selected.voltage + " В", selected.power, selected.height && selected.height.toLowerCase() + " группа", selected.stocked ? "В наличии" : "Под заказ"].filter(Boolean).join(" · ")}</span>
      </> : "Совпадений нет. Измените условия или отправьте требования менеджеру."}
    </div>
    <p>Для версии 220/380 В уточните схему подключения по артикулу. До заказа согласуйте с электриком нагрузку на линию с учётом соседнего оборудования.</p>
    <div className={css.actions}>
      <RequestLink origin="power" className="btn btn-solid" task={task}>Проверить исполнение с менеджером</RequestLink>
      {selected && <a className="btn" href={`/leasing/?sku=${encodeURIComponent(selected.code)}#leasing-calculator`}>Рассчитать лизинг</a>}
      {(line || height || code || budget || inStock) && <button className="btn" type="button" onClick={() => {setLine(""); setHeight(""); setCode(""); setBudget(""); setInStock(false);}}>Сбросить</button>}
    </div>
  </section>;
}
