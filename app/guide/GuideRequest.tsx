import { RequestLink } from "../components/RequestLink";
import styles from "./GuideRequest.module.css";

const offers = {
  restaurant: {
    title: "Какую машину поставить за баром?",
    hint: "Укажите в заявке число заказов после обеда и долю молочных напитков. Менеджер подберёт число групп и кофемолку под темп работы бара.",
    task: "Прошу подобрать кофемашину и кофемолку для ресторана. Укажите число групп, требования к подключению, стоимость комплекта и срок поставки.",
    format: "Ресторан / пекарня",
    action: "Запросить комплект для ресторана",
    href: "/solutions/restoran/#station-quote",
    link: "Рассчитать стоимость комплекта",
  },
  grinder: {
    title: "Нужна вторая кофемолка?",
    hint: "Укажите модель кофемашины, число сортов зерна и количество заказов в пиковый час. Это поможет сравнить одну кофемолку с парой для разных сортов.",
    task: "Прошу подобрать кофемолку для кофейни. Сравните варианты для одного и нескольких сортов зерна, укажите габариты, цену и срок поставки.",
    format: "Кофейня",
    action: "Запросить подбор кофемолки",
    href: "/products/grinders/",
    link: "Посмотреть кофемолки",
  },
  lineup: {
    title: "Какие две модели стоит сравнить?",
    hint: "В заявке можно указать ширину стойки, доступное напряжение и число бариста в смене. Менеджер сравнит подходящие исполнения по цене и наличию.",
    task: "Прошу сравнить две модели Sanremo для моей стойки. Укажите различия в комплектации, требования к подключению, цены и сроки поставки.",
    format: undefined,
    action: "Запросить сравнение моделей",
    href: "/prices/",
    link: "Посмотреть цены",
  },
};

export function GuideRequest({ topic }: { topic: keyof typeof offers }) {
  const offer = offers[topic];
  return <section data-guide-request={topic} className={styles.offer} aria-labelledby="guide-request-title">
    <h2 id="guide-request-title">{offer.title}</h2>
    <p>{offer.hint}</p>
    <div>
      <RequestLink origin={`guide_${topic}` as const} task={offer.task} format={offer.format} className="btn btn-solid">{offer.action}</RequestLink>
      <a href={offer.href}>{offer.link} →</a>
    </div>
  </section>;
}
