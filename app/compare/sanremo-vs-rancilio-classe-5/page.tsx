import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { CompetitorComparison } from "../CompetitorComparison";

const path = "/compare/sanremo-vs-rancilio-classe-5/";
const booklet = "https://www.ranciliogroup.com/app/uploads/2019/10/2021_HOST_RancilioGroup_Classe5_Catalogue_2022_EN.pdf#page=9";
export const metadata: Metadata = pageMetadata(path, {
  title: "Sanremo Zoe и D8 или Rancilio Classe 5 USB — сравнение кофемашин",
  description: "Rancilio Classe 5 USB Tall 2GR, Sanremo Zoe Competition и D8: габариты, мощность, управление, бойлер и выбор кофемашины для кофейни.",
}, "/photo/official/zoe-competition.jpg");

export default function Classe5ComparisonPage() {
  return <CompetitorComparison path={path} published="2026-12-26" modified="2026-12-28" checkCounter
    title="Sanremo Zoe и D8 или Rancilio Classe 5 USB"
    question="Какая кофемашина поместится на стойке шириной 800 мм для кофе с собой?"
    lead="По ширине корпуса подойдут две модели на две группы. Sanremo Zoe Competition Tall оставит 80 мм, Rancilio Classe 5 USB Tall — 29 мм. Для D8 нужно минимум 808 мм. Монтажные зазоры и место для кофемолки считайте отдельно."
    sanremoSlugs={["zoe-competition", "d8"]}
    choice="Измерьте самый высокий стакан вместе с весами, если ставите их под группу. У Classe 5 USB Tall под чашку предусмотрено до 145 мм. На Zoe Competition Tall проверьте, удобно ли вынуть полный стакан из-под носиков холдера."
    rivals={[{name: "Rancilio Classe 5 USB 2GR Tall", groups: "2", boiler: "Один бойлер", temperature: "Steady Brew", steam: "11 л", control: "Автоматическое дозирование", height: "До 145 мм", electrical: "4,75 кВт · 220–240 / 380–415 В", dimensions: "771 × 520 × 539 мм (Ш × В × Г)", compact: {name: "Classe 5 USB Compact 2GR Tall", width: 611, depth: 539}, price: "Уточнить у продавца", priceSources: [], specUrl: booklet}]}
  >
    <h2>Что изменится при переходе на Compact</h2>
    <p>У Classe 5 USB Compact 2GR Tall корпус шириной 611 мм вместо 771 мм у полноразмерной USB Tall. Вы освободите 160 мм по ширине, но объём бойлера уменьшится с 11 до 5 л. Мощность компактного европейского исполнения составляет 3,55 кВт. Для молочного меню проверьте, как быстро восстанавливается пар между заказами.</p>
    <p>Для ещё более узкого участка <a href="/compare/sanremo-vs-nuova-simonelli-appia/#compact">сравните Appia Life Compact шириной 554 мм</a>. Отдельно разметьте <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">место для кофемолки и питчера</a>.</p>
    <h2>Как проверить поток на 100–200 чашек в день</h2>
    <p>Возьмите чеки за самые загруженные 15 минут и <a href="/guide/kofemashina-dlya-kofejni/#100-cups">рассчитайте пиковый поток</a>. Повторите эту серию на Zoe Competition и Classe 5 USB. Замерьте время до выдачи последнего стакана и запишите, когда бариста ждал пара или освобождения группы.</p>
    <p>Если для одного сорта нужна общая температура на обеих группах, посмотрите D8 с PID. Для одновременной работы с двумя температурными рецептами <a href="/compare/sanremo-vs-la-marzocco-linea/#choice-answer">сравните D8 PRO и Linea</a>.</p>
    <h2>Дозирование и очистка в конце смены</h2>
    <p>У Classe 5 USB дозирование автоматическое, у S управление полуавтоматическое, у LEVA — рычажное. Easy Clean входит в стандарт USB и USB Tall. Наличие iSteam и C-Lever уточните при выборе комплектации.</p>
  </CompetitorComparison>;
}
