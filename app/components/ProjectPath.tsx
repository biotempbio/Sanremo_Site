import { sanremoCases, caseHref } from "@/lib/cases";
import { worldPosts, worldCover, worldPostHref } from "@/lib/world-posts";
import { ResponsiveImage } from "./ResponsiveImage";
import { RequestLink } from "./RequestLink";
import styles from "./ProjectPath.module.css";

// A family match does not identify an exact SKU or the options in the photograph.
const stories: Record<string, string[]> = {
  d8: ["sanremo-d8-obzor", "d8-australia-mummas-deli"],
  "cafe-racer": ["cafe-racer-polsha-nad-piekarnia", "cafe-racer-cornwall", "cafe-racer-indonesia-ombak"],
  opera: ["opera-ecuador-fankor", "opera-v-yuzhnoj-koree", "opera-2-australia"],
  you: ["sanremo-1059"],
};
const names: Record<string,string> = {d8:"D8", "cafe-racer":"Café Racer", opera:"Opera", you:"YOU"};
const local: Record<string,string[]> = {
  d8: ["coffee-combo", "pravda-coffee"], f18: ["st-riders", "chaika-krichala"],
  "cafe-racer": ["sedelice", "bistro-9-18"], zoe: ["utk-xsai"],
};

export function ProjectShelf({family, modelPage = false}: {family:string; modelPage?:boolean}) {
  const cases = (modelPage ? local[family] ?? [] : []).flatMap(slug => {
    const item = sanremoCases.find(c => c.slug === slug && c.model?.family === family);
    return item ? [{url:caseHref(item), photo:item.cover, title:item.name.value, detail:item.summary.value}] : [];
  });
  const posts = (stories[family] ?? []).flatMap(slug => {
    const post = worldPosts.find(p => p.slug === slug);
    const photo = post && worldCover(post);
    return post && photo ? [{url:worldPostHref(post),photo,title:post.title,detail:post.video ? "Смотреть видео" : "Посмотреть фотографии"}] : [];
  });
  const cards = [...cases,...posts].slice(0,3);
  if (!cards.length) return null;
  const familyName = names[family] ?? (family === "zoe" ? "Zoe" : "F18");
  return <section className={`wrap section-tight ${styles.shelf}`}>
    <p className="eyebrow">{cases.length ? "Примеры из практики" : "Sanremo в мире"}</p>
    <h2>{modelPage && cases.length ? "Линейка " : ""}{familyName} {family === "you" ? "в работе" : "за стойкой"}</h2>
    <div className={styles.cards}>{cards.map(card =>
      <a key={card.url} href={card.url}>
        <ResponsiveImage src={card.photo} alt={card.title + " · Sanremo " + familyName} width={720} height={480} sizes="(max-width: 700px) 95vw, 33vw" />
        <h3>{card.title}</h3><span>{card.detail}</span>
      </a>)}</div>
  </section>;
}

export function WorldNext({slug,title}:{slug:string;title:string}) {
  const family = Object.keys(stories).find(key => stories[key].includes(slug));
  if (!family) return null;
  const name = names[family];
  return <aside className={styles.next}>
    <h2>Выбор Sanremo {name}</h2>
    <p><a href={`/products/${family}/`}>Исполнения и цены {name}</a> · <a href="/guide/oborudovanie-dlya-kofejni/#counter">План стойки</a></p>
    <RequestLink origin="world" className="btn btn-solid" task={`Меня интересует Sanremo ${name}. Ориентир — «${title}». Прошу подобрать доступное в России исполнение и уточнить стоимость.`}>Запросить подбор {name}</RequestLink>
  </aside>;
}
