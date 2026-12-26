import { modelPartsPath } from "../parts/sections";
import styles from "./ModelCare.module.css";

const links = {
  bakery: ["/solutions/pekarnya/", "Кофе в пекарне"],
  network: ["/solutions/set-kofeen/", "Оснащение сети кофеен"],
  single: ["/solutions/odnogruppnye-kofemashiny/", "Машины с одной группой"],
  linea: ["/compare/sanremo-vs-la-marzocco-linea/", "Сравнение с La Marzocco Linea"],
  eagle: ["/compare/sanremo-vs-victoria-arduino-eagle-one/", "Сравнение с Victoria Arduino Eagle One"],
  rancilio: ["/compare/sanremo-vs-rancilio-classe-5/", "Сравнение с Rancilio Classe 5 USB"],
  appia: ["/compare/sanremo-vs-nuova-simonelli-appia/", "Сравнение с Nuova Simonelli Appia Life"],
  carimali: ["/compare/sanremo-vs-carimali/", "Сравнение с Carimali"],
  fiamma: ["/compare/sanremo-vs-fiamma/", "Сравнение с Fiamma"],
  cimbali: ["/compare/sanremo-vs-la-cimbali/", "Сравнение с La Cimbali M26"],
  water: ["/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny/", "Вода для кофемашины"],
  flow: ["/guide/kofemashina-dlya-kofejni/#peak-load", "Расчёт нагрузки в час пик"],
} as const;

// Only point to comparisons featuring the selected model.
const selection: Record<string, (keyof typeof links)[]> = {
  "d8": ["single", "appia", "rancilio", "carimali"],
  "d8-pro": ["network", "linea"],
  "zoe-competition": ["network", "bakery", "rancilio", "cimbali", "fiamma"],
  "zoe-compact": ["bakery", "flow"],
  "f18-mb": ["network", "eagle", "linea"],
  "f18-sb": ["bakery", "flow"],
  "cafe-racer": ["eagle", "flow"],
  "you": ["single", "water"],
};

export function SelectionLinks({ slug }: { slug: string }) {
  const keys = selection[slug] ?? ["flow", "water"];
  return <nav className={styles.choices} aria-label="Помощь с выбором">
    {keys.map(key => <a key={key} href={links[key][0]}>{links[key][1]} →</a>)}
  </nav>;
}

export function FamilyCare({ name, models }: { name: string; models: { slug: string; name: string }[] }) {
  if (!models.length) return null;
  return <section className="wrap section-tight">
    <h2>Обслуживание Sanremo {name}</h2>
    <p>Сверьте название модели на шильдике. Для обращения в сервис подготовьте серийный номер и описание неисправности.</p>
    {models.map(m => <div key={m.slug} className={styles.row}>
      <strong>{m.name}</strong>
      <a href={modelPartsPath(m.slug)} aria-label={`Запчасти для ${m.name}`}>Запчасти {m.name} →</a>
      <a href={`/service/?model=${m.slug}#request`} aria-label={`Обслуживание ${m.name}`}>Заявка на ремонт →</a>
    </div>)}
    {models.some(m => m.slug === "d8") && <p><a className="link-arrow" href="/guide/ezhednevnaya-chistka-sanremo-d8/">Ежедневная чистка D8 и D8 PRO →</a></p>}
  </section>;
}
