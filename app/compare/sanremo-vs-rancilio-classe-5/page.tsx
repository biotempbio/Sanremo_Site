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
  return <CompetitorComparison path={path} published="2026-12-26" modified="2026-12-27" checkCounter
    title="Sanremo Zoe и D8 или Rancilio Classe 5 USB"
    lead="При ширине места 800 мм сравните две высокие двухгрупповые машины для кофе с собой. Корпус Sanremo Zoe Competition Tall занимает 720 мм, Rancilio Classe 5 USB Tall — 771 мм. Для D8 нужны как минимум 808 мм по ширине корпуса. Отдельно оставьте место для подключения и обслуживания."
    sanremoSlugs={["zoe-competition", "d8"]}
    choice="Zoe Competition — теплообменная машина с электронным дозированием и таймером пролива, D8 — платформа с PID и общей температурной настройкой групп. Classe 5 USB Tall имеет автоматическое дозирование, один бойлер 11 л и высокие группы. У точной версии оценивайте мощность, высоту стакана, место для кофемолки и работу с паром."
    rivals={[{name: "Rancilio Classe 5 USB 2GR Tall", groups: "2", boiler: "Один бойлер", temperature: "Steady Brew", steam: "11 л", control: "Автоматическое дозирование", height: "До 145 мм", electrical: "4,75 кВт · 220–240 / 380–415 В", dimensions: "771 × 520 × 539 мм (Ш × В × Г)", compact: {name: "Classe 5 USB Compact 2GR Tall", width: 611, depth: 539}, price: "Уточнить у продавца", priceSources: [], specUrl: booklet}]}
  >
    <h2>Classe 5 USB, Tall и Compact</h2>
    <p>USB на две группы имеет корпус шириной 771 мм. У Compact 2GR ширина 611 мм, бойлер 5 л и мощность 3,55 кВт для европейской версии. Высокие группы Tall дают место под чашку до 145 мм. Для предложения с Compact проверяйте параметры компактной машины, а для USB Tall — полноразмерной.</p>
    <h2>Что поместится на стойке шириной 800 мм?</h2>
    <p>Корпус Classe 5 USB Tall оставит 29 мм по ширине, Zoe Competition Tall — 80 мм, а корпус D8 шириной 808 мм потребует ещё 8 мм. Эти остатки не учитывают монтажные зазоры и рабочую зону. Для выбора используйте чертёж и <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">план стойки с кофемолкой</a>.</p>
    <h2>Кофейня на 100–200 чашек в день</h2>
    <p>Для постоянного меню и повторяемых доз попробуйте Zoe Competition или Classe 5 USB. Если на стойке важна настройка температуры эспрессо на одном зерне, сопоставьте с D8. Если бариста одновременно использует два зерна с разной температурой, сравните <a href="/products/d8/d8-pro/">D8 PRO</a>. Подготовьте серию из реальных чеков в <a href="/guide/kofemashina-dlya-kofejni/#100-cups">расчёте пикового потока</a>, отдельно проверьте пар и место для высоких стаканов.</p>
    <p>Если вы рассматриваете ещё и Nuova Simonelli, <a href="/compare/sanremo-vs-nuova-simonelli-appia/">сравните версии Appia Life</a>. Все цены Sanremo в таблице ведут к конкретному исполнению.</p>
    <h2>Дозирование и очистка</h2><p>У Classe 5 USB автоматическое дозирование, у S — полуавтоматическое управление, у LEVA — рычажное. Easy Clean входит в стандарт USB и USB Tall; iSteam и C-Lever зависят от комплектации. Сопоставьте одинаковый цикл очистки с Zoe Competition и отдельно проверьте удобство дозирования D8.</p>
  </CompetitorComparison>;
}
