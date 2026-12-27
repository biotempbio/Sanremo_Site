import { editorialOffer } from "@/lib/editorial-offers";
import { money } from "@/lib/catalog";
import s from "./BarDecisions.module.css";

const shortlist=[
  [400000,"zoe-competition","Классический эспрессо и молоко","Проверьте, остались ли деньги на установку."],
  [500000,"zoe-competition","Первая кофейня с кофе навынос","Сравните высоту стакана и место для весов."],
  [600000,"d8","Два бариста, один температурный режим","Проверьте мощность линии и место под помол."],
  [700000,"d8-pro","Два рецепта с разной температурой","Проверьте оба сорта одновременно на разных группах."],
  [1500000,"cafe-racer","Открытый бар и отдельный нагрев кофе и пара","Сверьте глубину стойки и доступ к соединениям."]
] as const;

export function BudgetSteps(){
 return <section id="price-steps" className={`wrap ${s.block}`}>
 <h2>Какую двухгрупповую кофемашину купить в пределах бюджета?</h2>
 <p>Выберите задачу и верхнюю границу расходов. В каждой строке показано самое доступное складское исполнение рекомендованной модели на две группы. Остаток можно направить на оснащение.</p>
 <div className="solution-table-scroll"><table className="data solution-table">
 <thead><tr><th>Бюджет</th><th>Задача</th><th>Машина в наличии</th><th>Останется</th></tr></thead>
 <tbody>{shortlist.map(([limit,slug,why,check])=>{
 const item=editorialOffer(slug,2);
 const pick=item && item.sku.free>0 && item.sku.rrp<=limit ? item:null;
 return <tr key={limit}><td data-label="Бюджет">До {money(limit)}</td>
 <td data-label="Задача"><strong>{why}</strong><br/>{check}</td>
 <td data-label="Машина в наличии">{pick?<a href={pick.href}>{pick.model.name} · {money(pick.sku.rrp)}</a>:<a href="/prices/">Проверить другие модели в этом бюджете</a>}</td>
 <td data-label="Останется">{pick?money(limit-pick.sku.rrp):"—"}</td></tr>;
 })}</tbody></table></div>
 <h3>Проверка за одну пробную смену</h3>
 <ol><li>Владелец выбирает самые загруженные 15 минут по чекам и отмечает долю молочных напитков.</li>
 <li>Бариста повторяет заказы в той же последовательности. Отдельно записывает ожидание кофемолки, свободной группы и пара.</li>
 <li>Если заказы готовы вовремя, проверьте размер машины и смету. Если задержки только на помоле, проверьте кофемолку до перехода на более дорогую машину.</li></ol>
 <div className={s.links}><a href="/prices/">Все цены и исполнения</a><a href="/choose/#counter-fit">Проверить место на стойке</a><a href="/guide/ekonomika-kofejni/#launch-format">Рассчитать открытие</a></div>
 </section>;
}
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
