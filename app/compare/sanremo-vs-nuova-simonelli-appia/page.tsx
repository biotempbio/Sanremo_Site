import { competitorPrice } from "@/lib/competitor-prices";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { CompetitorComparison } from "../CompetitorComparison";

export const metadata: Metadata = pageMetadata("/compare/sanremo-vs-nuova-simonelli-appia/", {
  title: "Sanremo или Nuova Simonelli Appia Life — сравнение для кофейни",
  description: "Sanremo Zoe, D8 или Nuova Simonelli Appia Life: как выбрать для кофейни. Отличия Standard, Timer и XT, таблица двухгруппных исполнений, цены Sanremo и подключение.",
});

export default function AppiaComparisonPage() {
  return <CompetitorComparison
    path="/compare/sanremo-vs-nuova-simonelli-appia/"
    published="2026-11-16" modified="2026-12-28" checkCounter
    title="Sanremo или Nuova Simonelli Appia Life"
    question="Чем заменить Appia Life в кофейне с постоянным меню?"
    lead="Для повторяемых порций эспрессо сравните Sanremo Zoe Competition с Appia Life XT Volumetric. Обе машины позволяют дозировать пролив. Если бариста настраивает температуру под обжарку, рассмотрите D8 с общим регулятором PID для двух групп."
    sanremoSlugs={["zoe-competition", "d8"]}
    choice="Начните с обозначения Appia Life в смете. В таблице приведена XT Volumetric с TFT-дисплеем. У Timer на две или три группы дисплей показывает время пролива, а давление регулирует механический прессостат. Для Standard уточните размер корпуса и способ дозирования."
    rivals={[{
      name: "Appia Life XT 2 Groups Volumetric", compact: { name: "Appia Life Standard Compact 2 GR", width: 554, depth: 545 }, groups: "2", boiler: "Бойлер по техническому листу XT", temperature: "Настройки — по паспорту исполнения XT", steam: "11 л", control: "Волюметрика, TFT-дисплей", height: "Уточнить исполнение группы", electrical: "3,35 кВт; питание — по паспорту поставки", dimensions: "784 × 498 × 545 мм (Ш × В × Г)", ...competitorPrice("appia"), specUrl: "https://nuovasimonelli.com/en/machine/appia-life-2/",
    }]}
  >
    <h2>Как сравнить машины на одном заказе</h2>
    <p>Запрограммируйте порцию и приготовьте эспрессо и два капучино на одном зерне и помоле. Взвесьте каждую порцию эспрессо, запишите время пролива и проверьте, может ли бариста одновременно взбивать молоко. У Appia Life за предварительное смачивание таблетки отвечает Soft Infusion System. Проверьте, входит ли Easycream в выбранную комплектацию.</p>
    <p>Если нужно одновременно готовить два сорта при разной температуре, <a href="/products/d8/">сравните D8 и D8 PRO</a>. На <a href="/products/d8/d8-pro/">D8 PRO</a> температуру задают отдельно для каждой группы.</p>
    <h2 id="compact" style={{ scrollMarginTop: 120 }}>Поместится ли Appia Life Compact на стойке шириной 600 мм?</h2>
    <p>Ширина двухгруппной Appia Life Standard Compact составляет 554 мм. Из 600 мм останется 46 мм до учёта монтажных зазоров. Полноразмерная XT шире на 230 мм при той же глубине 545 мм. Выберите Compact в <a href="#counter-fit">расчёте места на стойке</a> и укажите свободную глубину.</p>
    <h2>Сколько места займёт замена Appia Life XT</h2>
    <p>В сравнении с корпусом XT шириной 784 мм Zoe Competition Tall освободит 64 мм, а D8 потребует ещё 24 мм. Если место ограничено, проверьте вылет паровой трубки и <a href="/compare/sanremo-vs-rancilio-classe-5/#choice-answer">сравните высокие группы Zoe и Rancilio Classe 5 USB Tall</a>.</p>
    <p>Для высокой посуды сравните также <a href="/compare/sanremo-vs-carimali/">Carimali Cento и Bubble</a>. Если выбираете управление температурой, посмотрите, чем отличаются <a href="/compare/sanremo-vs-fiamma/">Fiamma Caravel и Compass</a>.</p>
    <h2>Что запросить перед покупкой двухгруппной машины</h2>
    <ul><li>Полное обозначение исполнения, число и высоту групп.</li><li>Питание, выделенную мощность, подвод воды и слив.</li><li>Отдельные суммы за доставку, установку, запуск и обучение.</li><li>Контакты сервиса в вашем городе и сроки поставки расходников.</li></ul>
    <p>Включите в смету кофемолку и водоподготовку по <a href="/guide/oborudovanie-dlya-kofejni/">списку оборудования для кофейни</a>.</p>
  </CompetitorComparison>;
}
