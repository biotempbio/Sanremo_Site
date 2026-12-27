import { editorialOffer } from "@/lib/editorial-offers";
import { AVAILABILITY_LABEL, kw, money } from "@/lib/catalog";
import { RequestLink } from "./RequestLink";
import styles from "./FamilyChoice.module.css";

type Option = [model: string, label: string, groups: number];
type Choice = { title: string; text: string; options: Option[] };

const choices: Partial<Record<string, Choice[]>> = {
  "cafe-racer": [
    { title: "Café Racer на две группы", text: "Если в смене один бариста, проверьте, где он ставит питчер и взвешивает кофе. На узкой стойке место рядом с кофемолкой может быть полезнее третьей группы.", options: [["cafe-racer", "Выбрать две группы", 2]] },
    { title: "Café Racer на три группы", text: "Если в часы пик оба бариста ждут свободную группу, сравните трёхгруппное исполнение. До заказа сверьте ширину корпуса и мощность выбранной версии с проектом стойки.", options: [["cafe-racer", "Выбрать три группы", 3]] },
  ],
  zoe: [
    { title: "Zoe Compact или Competition", text: "Для высоких стаканов проверьте высоту группы в выбранном исполнении. Время пролива у Competition удобно отслеживать по таймеру.", options: [["zoe-compact", "Размеры Compact", 2], ["zoe-competition", "Оснащение Competition", 2]] },
    { title: "Zoe SAP или SED", text: "У Zoe SAP бариста сам останавливает подачу воды. В Zoe SED можно задать объём порции, чтобы во время пролива заняться молоком.", options: [["zoe-sap", "Ручной пролив SAP", 2], ["zoe-sed", "Дозирование SED", 2]] },
  ],
  d8: [
    { title: "D8 ONE для компактной стойки", text: "Если бариста готовит эспрессо по очереди, начните с одной группы. Сверьте ширину машины с местом под кофемолку и зону выдачи.", options: [["d8", "D8 ONE · 1 группа", 1]] },
    { title: "Две группы для утреннего потока", text: "Для эспрессо и основы капучино на одном зерне подойдёт D8. Если на соседней группе вы готовите второй сорт при другой температуре, выбирайте D8 PRO.", options: [["d8", "D8 · 2 группы", 2], ["d8-pro", "D8 PRO · 2 группы", 2]] },
    { title: "Три группы для параллельной работы", text: "Для стойки с двумя бариста сравните корпус D8 шириной 1036 мм и D8 PRO шириной 1037 мм. PRO позволяет настраивать температуру групп отдельно. Проверьте подключение и место для кофемолок.", options: [["d8", "D8 · 3 группы", 3], ["d8-pro", "D8 PRO · 3 группы", 3]] },
  ],
  f18: [
    { title: "Sanremo F18 SB", text: "В версии Single Boiler один бойлер. Если в меню преобладает один рецепт эспрессо, начните с SB. Число групп выбирайте по тому, сколько порций нужно готовить одновременно.", options: [["f18-sb", "F18 SB · 2 группы", 2], ["f18-sb", "F18 SB · 3 группы", 3]] },
    { title: "Sanremo F18 MB", text: "В мультибойлерной версии нагрев воды для кофе и подача пара регулируются отдельно. Это удобно, когда один бариста настраивает эспрессо, пока второй взбивает молоко.", options: [["f18-mb", "F18 MB · 2 группы", 2], ["f18-mb", "F18 MB · 3 группы", 3]] },
  ],
  opera: [
    { title: "Два рецепта на одной стойке", text: "На двух группах Opera можно параллельно готовить эспрессо из двух сортов. Для сравнения профилей на одном зерне сохраните дозу, помол и выход напитка, затем меняйте только профиль давления.", options: [["opera", "Sanremo Opera · 2 группы", 2]] },
    { title: "Когда достаточно одной группы", text: "Если вы тестируете обжарку по одной чашке и место на столе ограничено, сравните Opera с одногруппной YOU. Обе машины позволяют работать с профилем экстракции.", options: [["you", "Sanremo YOU · 1 группа", 1]] },
  ],
  you: [
    { title: "Как повторить удачную чашку", text: "Запишите дозу, выход эспрессо и время пролива. На следующей чашке оставьте тот же помол и сравните вкус при другом профиле давления.", options: [["you", "Sanremo YOU · 1 группа", 1]] },
    { title: "Если нужны две группы", text: "Когда за стойкой работают два бариста и нужно готовить два эспрессо параллельно, рассмотрите Opera. У неё две группы и возможность настраивать профиль экстракции.", options: [["opera", "Sanremo Opera · 2 группы", 2]] },
  ],
};

function PricedOptions({ options, family }: { options: Option[]; family: string }) {
  const pair = options.flatMap(([model, , groups]) => {
    const offer = editorialOffer(model, groups);
    return offer ? [offer] : [];
  });
  if (!pair.length) return null;
  // X dimensions of the 2GR bodies in the Zoe manual, p. 19. Raw triples do not preserve axis order.
  const compareZoe = family === "zoe" && pair.some(({sku}) => sku.model === "zoe-compact" && sku.groups === 2)
    && pair.some(({sku}) => sku.model === "zoe-competition" && sku.groups === 2);
  const names = pair.map(({ sku }) => `${sku.modelName}, ${sku.groups} гр. (код ${sku.code})`).join(" и ");
  const task = pair.length > 1
    ? `Сравниваю исполнения Sanremo ${names}. Прошу прислать КП на оба варианта с габаритами, требованиями к подключению и сроками поставки.`
    : `Прошу прислать КП на Sanremo ${names}. Укажите габариты, требования к подключению и срок поставки.`;
  return <div className={styles.pair}>
    {compareZoe ? (
      <p>Ширина корпуса Compact — 530 мм, Competition — 720 мм. На стойке с Compact останется на 190 мм больше места для помола. Оставьте зазоры для подключения и обслуживания.</p>
    ) : null}
    {pair.map(({ sku, href }) => (
      <a key={sku.code} href={href} data-quoted-sku={sku.code} data-zoe-option={family === "zoe" ? sku.code : undefined}>
        <strong>{sku.modelName}{family !== "zoe" && ` · ${sku.groups} гр.`}</strong>
        <b className="num">{money(sku.rrp)}</b>
        {family !== "zoe" && <span>{[
          sku.edition !== "Base" && sku.edition,
          sku.vendorCode ? "Арт. " + sku.vendorCode : "Код " + sku.code,
          family === "cafe-racer" && (sku.groups === 2 || sku.groups === 3) && "Ширина " + (sku.groups === 2 ? 877 : 1057) + " мм",
        ].filter(Boolean).join(" · ")}</span>}
        {family === "zoe" && <span>{[sku.vendorCode && "Арт. " + sku.vendorCode, sku.groupHeight && sku.groupHeight + " группа"].filter(Boolean).join(" · ") || "Код " + sku.code}</span>}
        <span>{[sku.color, sku.voltage && `${sku.voltage} В`, sku.power && `${kw(sku.power)} кВт`, AVAILABILITY_LABEL[sku.availability]].filter(Boolean).join(" · ")}</span>
      </a>
    ))}
    <RequestLink origin={pair.length > 1 ? "comparison" : "family"} className="btn" task={task}>
      {pair.length > 1 ? "Сравнить в одном КП" : "Запросить КП на эту версию"}
    </RequestLink>
  </div>;
}

export default function FamilyChoice({ family }: { family: string }) {
  const panels = choices[family];
  if (!panels) return null;
  return <section className="wrap section-tight guide-decision" aria-label="Выбор исполнения">
    {panels.map(({ title, text, options }) => (
      <div className={styles.panel} key={title}>
        <h2>{title}</h2>
        <p>{text}</p>
        {["zoe", "d8", "you", "cafe-racer", "f18", "opera"].includes(family) ? <PricedOptions options={options} family={family} /> : <div className={styles.links}>
          {options.map(([model, label, groups]) => {
            const offer = editorialOffer(model, groups);
            return offer && <a key={label} href={offer.href}>{label}<span aria-hidden="true"> →</span></a>;
          })}
        </div>}
      </div>
    ))}
  </section>;
}
