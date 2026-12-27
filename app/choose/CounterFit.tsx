"use client";
import {useState} from "react";
import {checkCounter} from "@/lib/counter-fit.mjs";
import css from "./CounterFit.module.css";

type Offer={slug:string; name:string; code:string; sku:string; href:string; width:number|null; depth:number|null;
  height:string|null; volts:string|null; power:number|null; price:number; stock:boolean; groups:number; finish:string};
const initial={width:"",depth:"",volts:"",power:"",price:"",groups:"",baristas:"",tall:false,stock:true};
const measures=[["width","Ширина, мм"],["depth","Глубина, мм"],["power","Мощность линии, кВт"],["price","Бюджет на машину, ₽"]] as const;
const fmt=new Intl.NumberFormat("ru-RU");
export default function CounterFit({rows}:{rows:Offer[]}){
 const [f,set]=useState(initial);
 const invalid=measures.filter(([k])=>f[k]!=="" && (!/^\d+([.,]\d+)?$/.test(f[k]) || !(Number(f[k].replace(",","."))>0) || !Number.isFinite(Number(f[k].replace(",",".")))));
 const list=rows.map(row=>({...row,...checkCounter(row,f)}));
 return <section id="counter-fit" className={css.box}>
 <h2>Какая кофемашина поместится на стойке?</h2>
 <p>Сравните Zoe Competition, D8, D8 PRO и Café Racer. Для замены машины укажите свободное место под корпус за вычетом зазоров и зоны помола. Пустое поле оставляет параметр без ограничения.</p>
 <div className={css.fields}>{measures.map(([k,label])=><label key={k}>{label}
 <input inputMode="decimal" name={"fit-"+k} value={f[k]} aria-invalid={invalid.some(([id])=>id===k)} onChange={e=>set({...f,[k]:e.target.value.trim()})}/></label>)}
 <label>Питание<select value={f.volts} onChange={e=>set({...f,volts:e.target.value})}><option value="">Любое</option><option value="220">220 В</option><option value="380">380 В</option></select></label>
 <label>Число групп<select value={f.groups} onChange={e=>set({...f,groups:e.target.value})}><option value="">Любое</option>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Работа за стойкой<select value={f.baristas} onChange={e=>set({...f,baristas:e.target.value})}><option value="">Любой состав</option><option value="1">Один бариста</option><option value="2">Двое готовят параллельно</option></select></label>
 <div><label><input type="checkbox" checked={f.tall} onChange={e=>set({...f,tall:e.target.checked})}/> Высокая группа</label>
 <label><input type="checkbox" checked={f.stock} onChange={e=>set({...f,stock:e.target.checked})}/> Только в наличии</label></div>
 </div>
 <div className={css.actions}><button type="button" onClick={()=>set(initial)}>Сбросить условия</button>
 <span role="status">{invalid.length?"Введите положительное число. Проверьте поля «"+invalid.map(i=>i[1]).join("», «")+"».":"По заданным условиям найдено исполнений — "+list.filter(r=>r.status==="match").length}</span></div>
 {f.baristas==="2"&&<p>Для двух одновременных проливов оставлены машины от двух групп. Если один бариста занимается только молоком, выберите «Любой состав».</p>}
 {!invalid.length && ["match","check","blocked"].map(status=>{
 const options=list.filter(r=>r.status===status);
 if(!options.length)return status==="match"?<p key={status}>Совпадений нет. Посмотрите ограничения ниже или измените условия.</p>:null;
 const content=<ul className={css.items}>{options.map(r=><li key={r.code}>
 <div><a href={r.href}>{r.name} · {r.groups} гр. · {r.finish}</a><small>{r.sku} · {r.stock?"В наличии":"Под заказ"}</small></div>
 <div>{r.width&&r.depth?r.width+" × "+r.depth+" мм":"Уточнить размеры"}<small>{[r.volts?r.volts+" В":"Уточнить питание",r.power?fmt.format(r.power)+" кВт":"Уточнить мощность"].join(" · ")}</small></div>
 <b>{fmt.format(r.price)} ₽</b>
 {r.status!=="match"&&<div className={css.reason}>{r.blocked.length>0&&"Вне условий — "+r.blocked.join(", ")} {r.missing.length>0&&"Проверить — "+r.missing.join(", ")}</div>}</li>)}</ul>;
 return status==="match"?<div key={status} data-fit="match">{content}</div>:<details key={status} data-fit={status}><summary>{status==="check"?"Нужно уточнить характеристики":"Почему исключены другие исполнения"} ({options.length})</summary>{content}</details>;
 })}
 <p>Размеры указаны по ширине и глубине. Перед заказом монтажник должен проверить опоры, слив и подключение по паспорту выбранного артикула. Для замены <a href="/guide/#machine-replacement">сравните машину с действующей</a>.</p>
 </section>;
}
