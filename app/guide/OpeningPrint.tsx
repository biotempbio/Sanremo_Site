"use client";

import { useRef } from "react";
import styles from "./OpeningPrint.module.css";

type Equipment = { label:string; quantity:number; code:string; price:number; include:boolean };
type Expense = { label:string; value:string };
type Props = {
  equipment:Equipment[];
  expenses:Expense[];
  subtotal:number;
  lease:number;
  total:number;
};

const rub = (value:number) => value.toLocaleString("ru-RU")+" ₽";

export function OpeningPrint({equipment,expenses,subtotal,lease,total}:Props) {
  const sheet = useRef<HTMLElement>(null);
  const incomplete = expenses.some(item=>!item.value);
  function printList() {
    if (!sheet.current) return;
    // Print a single sheet outside the guide's narrow columns and sticky navigation.
    const paper = sheet.current.cloneNode(true) as HTMLElement;
    paper.classList.add(styles.printPage);
    const cleanup = () => {
      paper.remove();
      document.body.classList.remove(styles.printMode);
      window.removeEventListener("afterprint",cleanup);
    };
    document.body.appendChild(paper);
    document.body.classList.add(styles.printMode);
    window.addEventListener("afterprint",cleanup);
    try {window.print();} catch {cleanup();}
  }

  return <div className={styles.wrap}>
    <details>
      <summary>Список для запроса условий</summary>
      <article className={styles.sheet} data-opening-list="" ref={sheet}>
        <strong>SANREMO · sanremomachines.ru</strong>
        <h3>Оснащение кофейни к открытию</h3>
        <p>Прошу подтвердить стоимость, наличие и сроки поставки по выбранным позициям.</p>
        {equipment.map(item=><div className={styles.line} key={item.code}>
          <div><b>{item.label}</b><br/>Код {item.code} · {item.quantity} шт. × {rub(item.price)}
            {item.include && <small>Запрос условий лизинга</small>}
          </div>
          <b>{rub(item.price*item.quantity)}</b>
        </div>)}
        {expenses.length>0 && <h4>Прочие расходы по оценке покупателя</h4>}
        {expenses.map(item=><div className={styles.line} key={item.label}>
          <span>{item.label}</span><span>{item.value ? rub(Number(item.value)) : "Уточнить"}</span>
        </div>)}
        <div className={styles.line}><b>{incomplete?"Итого по известным суммам":"Итого к открытию"}</b><b>{rub(total)}</b></div>
        <p>В том числе оборудование — {rub(subtotal)}.</p>
        {lease>0 && <p>Из стоимости оборудования для расчёта лизинга выбрано {rub(lease)}. Прошу указать аванс, срок, график платежей, выкуп и полную сумму договора. Решение и условия зависят от рассмотрения заявки.</p>}
        <p>Город установки ___________________________</p>
        <p>Предпочтительная дата запуска __________________</p>
      </article>
    </details>
    <button type="button" className="btn" onClick={printList}>Распечатать список</button>
  </div>;
}
