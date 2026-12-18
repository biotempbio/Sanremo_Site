import { counterMachines as examples } from "@/lib/counter-machines";
import { editorialOffer } from "@/lib/editorial-offers";
import { formatPrice, stockSummary } from "@/lib/format";

export function GroupChoice() {
  const rows = examples.flatMap((item) => {
    const offer = editorialOffer(item.slug, item.groups);
    return offer ? [{ ...item, offer }] : [];
  });
  if (!rows.length) return null;
  return (
    <section className="wrap section-tight" id="group-choice" aria-labelledby="group-title" style={{scrollMarginTop: 110}}>
      <h2 id="group-title">Сколько групп нужно кофемашине?</h2>
      <p className="lead">Возьмите за пример самую загруженную четверть часа. Как часто готовая порция кофе ждёт свободной группы?</p>
      <div className="table-scroll solution-table-scroll">
        <table className="data solution-table" aria-label="Сравнение кофемашин по числу групп">
          <thead><tr><th>Группы</th><th>Работа в час пик</th><th>Модель и габариты</th><th>Цена исполнения</th></tr></thead>
          <tbody>{rows.map(({groups, title, criterion, width, depth, offer}) => (
            <tr key={groups}>
              <td data-label="Группы"><a href={`/products/?groups=${groups}#catalog`}>{title} →</a></td>
              <td data-label="Работа в час пик">{criterion}</td>
              <td data-label="Модель и габариты"><div><a href={offer.href}>{offer.model.name}</a><br/>Ширина {width} мм<br/>Глубина {depth} мм</div></td>
              <td data-label="Цена исполнения"><div><a href={offer.href}>{formatPrice(offer.sku.rrp)}</a><br/>{stockSummary(offer.sku.free)}</div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="small">Для трёхгруппной D8 требуется на 228 мм больше ширины, чем для двухгруппной. В габариты корпуса не входят монтажные зазоры и место для обслуживания.</p>
      <p><a href="/cases/coffee-combo/">Как три бариста работают на D8 в Coffee Combo</a> · <a href="/guide/oborudovanie-dlya-kofejni/#counter">Проверить размеры стойки</a></p>
      <p><a href="/solutions/odnogruppnye-kofemashiny/">Одногруппные модели →</a> · <a href="/guide/dvuhgruppnaya-kofemashina/">Как выбрать двухгруппную машину →</a></p>
    </section>
  );
}
