import styles from "./CommercialReference.module.css";

export function ShiftAcceptance() {
  return <section className={styles.root} id="shift-acceptance">
    <h2>Проверка кофемашины перед покупкой: 15 минут работы</h2>
    <p>Выберите пробную серию из <a href="#daily-capacity">таблицы дневной нагрузки</a>. Проверьте долю молочных напитков по своим чекам, а для новой точки задайте её как предположение и повторите тест с более высоким значением.</p>
    <div className={styles.grid}><article className={styles.card}><h3>Перед тестом</h3><p>Запишите дозу, вес готового эспрессо, объём молока, число бариста и температуру рецептов. Разместите кофемолку и питчеры как на будущей стойке.</p></article><article className={styles.card}><h3>После теста</h3><p>Посчитайте выданные напитки, максимальное ожидание и повторно приготовленные чашки. Если ограничение связано с операцией помола или молока, проверьте организацию стойки отдельно.</p></article></div>
    <p><a href="/products/d8/#d8-comparison">Сравнить D8 и D8 PRO</a> · <a href="/guide/ekonomika-kofejni/#model-investment">Сравнить вложения в оборудование</a> · <a href="/cases/coffee-combo/">Пример стойки с D8 на три группы</a></p>
  </section>;
}
