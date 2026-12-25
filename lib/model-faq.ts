import { Family, Model, Sku, architectureForModel, money, stockUnitsOfModel } from "@/lib/catalog";
import { Question } from "@/lib/seo";

export function modelQuestions(model: Model): Question[] {
  const groups = model.groupsAvailable.join(" / ");
  const stock = stockUnitsOfModel(model.slug);
  const specific: Record<string, Question[]> = {
    "zoe-competition": [
      { question: "Чем Zoe Competition отличается от Zoe Compact?", answer: "Competition оснащена таймером пролива и электронным дозированием. У двухгруппного исполнения Competition Tall ширина 720 мм, глубина 524 мм. Compact выбирают, когда важно сократить ширину корпуса. Сверьте высоту группы и подключение по артикулу." },
    ],
    "d8": [
      { question: "Что означает D8 ONE, 2GR и 3GR?", answer: "D8 ONE — одногруппное исполнение D8. Обозначения 2GR и 3GR означают две и три группы соответственно. У D8 ширина двухгруппного корпуса 808 мм, трёхгруппного — 1036 мм." },
    ],
    "d8-pro": [
      { question: "Какие размеры Sanremo D8 PRO на две и три группы?", answer: "Ширина и глубина двухгруппного корпуса — 807 × 554 мм, трёхгруппного — 1037 × 554 мм. Для монтажа отдельно учтите место для воды, слива и доступа к обслуживанию." },
    ],
    "cafe-racer": [
      { question: "Как купить Café Racer Racing или Naked?", answer: "Racing и Naked — варианты оформления Café Racer. Выберите число групп, отделку и артикул в таблице исполнений. Цена и наличие указаны для каждого артикула; условия поставки уточните у дилера." },
    ],
  };
  return [
    ...(specific[model.slug] ?? []),
    { question: `Сколько групп у Sanremo ${model.name}?`, answer: `Число групп в исполнениях ${model.name}: ${groups}. Доступные сочетания зависят от артикула.` },
    { question: `Сколько стоит Sanremo ${model.name}?`, answer: `Цена начинается от ${money(model.priceFrom)}. Цена выбранной конфигурации показана рядом с её артикулом и наличием.` },
    { question: `Есть ли Sanremo ${model.name} на складе?`, answer: stock ? `Модель есть на складе в Москве${stock >= 3 ? ` — ${stock} шт.` : ""}. Статус нужного цвета и исполнения смотрите по артикулу.` : `Сейчас свободных единиц модели на складе в Москве нет. Возможность заказа конкретного исполнения уточняйте у дилера.` },
    { question: `Где найти характеристики и запчасти для ${model.name}?`, answer: `Бойлерная система ${model.name} — ${architectureForModel(model)}. Мощность, напряжение и габариты смотрите в карточке выбранного исполнения. Совместимые детали ищите в разделе запчастей.` },
  ];
}

export function familyQuestions(family: Family, models: Model[], skus: Sku[]): Question[] {
  const groups = [...new Set(models.flatMap((model) => model.groupsAvailable))].sort().join(" / ");
  const stocked = skus.some((sku) => sku.free > 0);
  const prices = skus.map((sku) => sku.rrp).filter((price) => price > 0);
  const priceFrom = prices.length ? Math.min(...prices) : null;
  return [
    { question: `Сколько групп у Sanremo ${family.name}?`, answer: `В линейке ${family.name} доступны исполнения с числом групп: ${groups}. Число групп каждого артикула указано в таблице.` },
    { question: `Какие версии входят в линейку ${family.name}?`, answer: models.map((model) => model.name).join(", ") + ". Характеристики каждой версии приведены на её странице." },
    { question: `Сколько стоит Sanremo ${family.name}?`, answer: priceFrom !== null ? `Цена начинается от ${money(priceFrom)}. Цена каждого исполнения указана в таблице.` : "Цена нужного исполнения доступна по запросу у дилера." },
    { question: `Есть ли ${family.name} на складе в Москве?`, answer: stocked ? `Да, отдельные исполнения ${family.name} есть на складе в Москве. Наличие каждого артикула указано в таблице.` : `Сейчас исполнений ${family.name} на складе в Москве нет. Доступна поставка под заказ.` },
    { question: `Какой срок поставки ${family.name} под заказ?`, answer: "Поставка из Италии занимает 6–8 недель. Исполнения со статусом «На складе в Москве» отгружаются со склада." },
    { question: `Какая гарантия на ${family.name}?`, answer: "Гарантия составляет 12 месяцев с даты продажи. Гарантийные обращения принимает дилер, у которого куплена машина." },
    { question: `Кто монтирует и запускает ${family.name}?`, answer: "Монтаж и запуск выполняют дилеры и сервисные партнёры по России. При сложных случаях подключается технический специалист BIO." },
    { question: `Можно ли купить ${family.name} в лизинг?`, answer: "Да. Для покупки в лизинг оставьте заявку: подготовим документы для лизинговой компании." },
    { question: `Как купить кофемашину Sanremo ${family.name}?`, answer: "Выберите исполнение с подходящими группами, оснащением и подключением. В карточке указаны его РРЦ и наличие. Добавьте машину в корзину и оформите заказ: оплата — по счёту. Поставку и установку также можно согласовать с дилером в своём регионе." },
    { question: `На какой поток рассчитана ${family.name}?`, answer: `Подходящий поток зависит от числа групп и рабочего меню. Сравните версии ${family.name} в таблице и пройдите подбор по числу чашек в день.` },
  ];
}
