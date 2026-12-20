import { parts, models, skuByCode } from "@/lib/catalog";
import { capriParts } from "@/lib/capri-parts";
import { plainArticle } from "@/lib/format";
import type { PartRow } from "./PartsClient";

const capriCodes = new Set(capriParts.map((part) => part.code));
const existingCodes = new Set(parts.map((part) => part.code));
const allParts = [...parts, ...capriParts.filter((part) => !existingCodes.has(part.code))];
export const rows: PartRow[] = allParts.map((p) => {
  const linked = p.fits.map((c) => skuByCode(c)).filter(Boolean);
  const names = [...new Set([...linked.map((s) => s!.modelName), ...(capriCodes.has(p.code) ? ["Capri"] : [])])];
  const slugs = [...new Set(linked.map((s) => s!.model))];
  return {
    code: p.code,
    article: plainArticle(p.article),
    name: p.name,
    node: p.node,
    rrp: p.rrp,
    stock: p.stock,
    availability: p.availability,
    models: names,
    modelSlugs: slugs,
  };
});

// Classify the component, never infer machine compatibility from its name.
const types: [string, string, RegExp, string][] = [
  ["uplotneniya", "Прокладки и уплотнения", /уплотн|проклад|о-ринг|манжет/i, "Сверьте внутренний и наружный диаметры, толщину и место установки. Для прокладки группы важен также профиль кромки."],
  ["klapany", "Клапаны", /клапан/i, "Укажите назначение клапана и маркировку корпуса. Для электромагнитной версии добавьте напряжение катушки."],
  ["elektronika", "Управление и электрика", /тумблер|клавиат|плат[аыу]|электрон|кабел|переключ|кноп|реле|блок управ|провод|диспле|конденсатор|предохранитель|коммуникац|прожектор|ламп|светодиод|модуль|экран/i, "Для платы нужны номер ревизии и исполнение машины. Для клавиатуры укажите число кнопок и расположение над группой."],
  ["datchiki", "Датчики и измерительные приборы", /датчик|манометр|монометр|прессостат|расходом|преобразоват|термостат|зонд|транслукт/i, "Проверьте обозначение на схеме и место измерения. Для манометра укажите диапазон шкалы и число стрелок."],
  ["nagrev", "Бойлеры и нагревательные элементы", /бойлер|кот[её]л|нагрев|тэн|изоляци|теплообмен/i, "Уточните, к какому бойлеру относится деталь. Для нагревателя укажите мощность и напряжение по маркировке."],
  ["par", "Паровые краны и подача воды", /парово|парова|паровы|кран|форсунка для воды|насадк|подачи воды|пара( |,)/i, "Укажите сторону установки и тип управления краном. Для наконечника важны число отверстий и резьба."],
  ["gidravlika", "Трубки, помпы и соединения", /электродвигател|инжектор|жигл|труб|фитинг|шланг|соедин|соеден|помп|насос|мотор|жикл|штуцер|переходник|тройник|гидравл|угольник|коллектор/i, "Для трубки отметьте обе точки подключения на схеме. У помпы сверьте маркировку и тип соединения с мотором."],
  ["gruppa", "Заварочная группа и холдеры", /групп|холдер|фильтр|портаф|сетк|душ|диффузор|рожок|экстракц|носик|инфузион/i, "Для холдера укажите число носиков и форму крепления. Для сетки душа сверьте диаметр и способ фиксации."],
  ["korpus", "Корпус и облицовка", /панел|рама|корпус|боков|крышк|правая|левая|задн|каплесбор|поддон|защитн|реш[её]тк|опора|ножк|облицовк/i, "Укажите число групп, цвет и расположение детали со стороны бариста. Для панелей важны также исполнение и год выпуска."],
  ["prochee", "Комплекты, крепёж и другие детали", /.*/, "Если на схеме несколько похожих элементов, укажите страницу и номер позиции. Для комплекта перечислите детали, которые требуется заменить."],
];

const typeBuckets = new Map<string, PartRow[]>();
for (const part of rows) {
  const [slug] = types.find(([, , pattern]) => pattern.test(part.name))!;
  if (!typeBuckets.has(slug)) typeBuckets.set(slug, []);
  typeBuckets.get(slug)!.push(part);
}
export const byType = types.map(([slug, name, , intro]) => ({
  slug, name, intro, items: typeBuckets.get(slug) ?? [], model: undefined,
})).filter(section => section.items.length);

export const byModel = models.map(model => ({
  slug: model.slug, name: model.name, model,
  items: rows.filter(row => row.modelSlugs.includes(model.slug)),
  intro: `Укажите серийный номер Sanremo ${model.name} и артикул со схемы. Если номер детали неизвестен, выберите симптом или опишите узел в заявке.`,
})).filter(section => section.items.length >= 10);
export const sections = [...byType, ...byModel];
export const partPath = (slug: string) => `/parts/${slug}/`;

// Keep the full catalogue filter for models without a dedicated section.
export function modelPartsPath(slug: string, query?: string) {
  const dedicated = byModel.some(section => section.slug === slug);
  const base = dedicated ? partPath(slug) : "/parts/";
  const params = new URLSearchParams();
  if (!dedicated) params.set("model", slug);
  if (query) params.set("q", query);
  return params.size ? `${base}?${params}` : base;
}
