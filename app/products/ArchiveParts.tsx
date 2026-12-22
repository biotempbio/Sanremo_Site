import { ARCHIVE_MODELS, type ArchiveModelSlug } from "@/lib/archive-models";
import { parts } from "@/lib/catalog";
import { byType, partPath } from "../parts/sections";

// Recheck the full model label and article against the current catalogue at build time.
const examples: Partial<Record<ArchiveModelSlug, string[]>> = {
  verona: ["10112290A", "10302088B", "10602010B"],
  "verona-rs": ["10303109A", "10652058B", "10402609"],
  torino: ["10602010B", "10304169", "10112290A"],
  napoli: ["10111015", "10302130B", "10652058B"],
};

export function ArchiveParts({ slug }: { slug: ArchiveModelSlug }) {
  const name = ARCHIVE_MODELS[slug].name;
  const links = (examples[slug] ?? []).flatMap(article => {
    const part = parts.find(p => p.article === article &&
      p.model?.split(",").some(label => label.trim().toUpperCase() === name.toUpperCase()));
    if (!part) return [];
    const section = byType.find(group => group.items.some(item => item.code === part.code));
    if (!section) return [];
    return [<a key={article} className="small" style={{paddingBlock:14, borderBottom:"1px solid var(--line)"}}
      href={partPath(section.slug) + "#part-" + part.code}>{part.name}</a>];
  });
  if (!links.length) return null;
  return <section className="wrap section-tight">
    <h2>Запчасти Sanremo {name} по артикулу</h2>
    <p>Сверьте номер со схемой вашей машины. По ссылке можно проверить цену и наличие детали. Для проверки совместимости понадобится серийный номер.</p>
    <div className="grid g3">{links}</div>
  </section>;
}
