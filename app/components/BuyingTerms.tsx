/** Short buyer-facing terms shared by the commercial landing and core model pages. */
export function BuyingTerms() {
  return <section className="sanremo-buying-terms" aria-labelledby="buying-terms-title">
    <h3 id="buying-terms-title">Покупка, гарантия и сервис</h3>
    <p>ООО «КОМПАНИЯ БИО» — продавец при заказе на сайте, ИНН 4632236086. Гарантия — 12 месяцев с даты продажи. Оплата по счёту после подтверждения наличия и срока поставки. Стоимость доставки согласуется отдельно до оплаты.</p>
    <p>При обращении по гарантии сообщите продавцу модель, серийный номер и дату покупки. Приложите фото заводской таблички и опишите, на каком этапе возникает неисправность.</p>
    <nav aria-label="Условия покупки"><a href="/order-terms/">Заказ и реквизиты</a><a href="/delivery/">Доставка и самовывоз</a><a href="/service/">Сервис и запчасти</a></nav>
  </section>;
}
