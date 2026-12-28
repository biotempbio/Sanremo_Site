import s from "./BarDecisions.module.css";

export function Starter(){
 return <><h3>Что купить вместе с первой кофемашиной?</h3>
 <div className={s.steps}>{[
 ["Кофе с собой","Для одного бленда заложите кофемолку, весы, темпер и фильтр для воды. Примерьте высокий стакан вместе с весами."],
 ["Островок","Добавьте подстольный холодильник и место для отходов. Разметьте зону приёма оплаты, чтобы кассир не перекрывал выдачу."],
 ["Кофейня с залом","Учтите посуду и её мойку. Для второго сорта добавьте отдельную кофемолку и проверьте, хватает ли общей температуры пролива."]
 ].map(([label,txt])=><div key={label}><strong>{label}</strong><p>{txt}</p></div>)}</div>
 <a href="/guide/ekonomika-kofejni/#launch-format">Посчитать три варианта комплектации Zoe</a></>;
}
export function HeatChoice(){
 return <div id="heat-choice" className={s.heat}>
 <h3>Обязательно ли покупать мультибойлерную машину для двух сортов?</h3>
 <p>Нет. Если отличаются только доза и помол, достаточно общей температуры. Для одновременной работы при разных температурах подойдёт Sanremo D8 PRO с одним бойлером. У Café Racer нагрев воды для эспрессо отделён от парового бойлера.</p>
 <div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Система</th><th>Что контролирует бариста</th><th>Модель</th></tr></thead>
 <tbody>{[
 ["Теплообменник","Объём порции для постоянного меню","Zoe Competition","/products/zoe/zoe-competition/"],
 ["Гибридные группы, PID","Общую температуру для всех групп","D8","/products/d8/d8/"],
 ["Гибридные группы, PID","Температуру каждой группы отдельно при одном бойлере, от 90 до 98 °C","D8 PRO","/products/d8/d8-pro/#d8-pro-recipes"],
 ["Мультибойлер, PID","Контуры кофе и пара раздельно","Café Racer","/products/cafe-racer/cafe-racer/"]
 ].map(([system,action,label,url])=><tr key={label}><td data-label="Система">{system}</td><td data-label="Управление">{action}</td><td data-label="Модель"><a href={url}>{label}</a></td></tr>)}</tbody></table></div>
 <p><a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf#page=112">Настройка температуры D8 PRO в руководстве, с. 112</a></p></div>;
}
