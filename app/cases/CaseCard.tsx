import { ResponsiveImage } from "@/app/components/ResponsiveImage";
import { caseHref, type SanremoCase } from "@/lib/cases";
import { CardAction } from "@/app/components/ActionArrow";

export function CaseCard({ entry, compact = false, onOpenGallery }: { entry: SanremoCase; compact?: boolean; onOpenGallery?: (entry: SanremoCase) => void }) {
  const href = caseHref(entry);
  const coverPhoto = entry.photos.find((photo) => photo.value === entry.cover);
  const portraitCover = Boolean(coverPhoto?.width && coverPhoto?.height && coverPhoto.height > coverPhoto.width);
  const image =
    <ResponsiveImage src={entry.cover} width={coverPhoto?.width ?? 1200} height={coverPhoto?.height ?? 900}
      sizes="(max-width: 760px) 100vw, (max-width: 1024px) 50vw, 33vw"
      alt={coverPhoto?.alt ?? `${entry.name.value}, ${entry.city.value} — Sanremo${entry.model ? " " + entry.model.value : ""}`} style={portraitCover ? { objectFit: "contain" } : undefined} />;
  if (onOpenGallery && !compact) {
    return <article className="case-card case-card-index" id={entry.slug}>
      <button type="button" className="case-card-photo case-card-photo-button" onClick={() => onOpenGallery(entry)} aria-label={`Смотреть фотографии ${entry.name.value}, ${entry.photos.length}`}>{image}</button>
      <div className="case-card-copy">
        <p className="eyebrow">{entry.city.value} · {entry.format.value}</p>
        <h3>{entry.page ? <a href={href}>{entry.name.value}</a> : entry.name.value}</h3>
        {entry.address && <p className="case-card-location">{entry.address.value}</p>}
        <p className="case-card-description">{entry.summary.value}</p>
        <div className="case-card-foot">
          {entry.model ? <a href={`/products/${entry.model.family}/`}>Sanremo {entry.model.value}{entry.groups ? ` · ${entry.groups.value} гр.` : ""}</a> : <span>Оборудование Sanremo</span>}
          <button type="button" className="case-card-gallery-link" onClick={() => onOpenGallery(entry)}>Смотреть фото · {entry.photos.length}</button>
        </div>
      </div>
    </article>;
  }
  return <article className={`case-card${compact ? " case-card-compact" : ""}`} id={entry.slug}>
    {onOpenGallery ? <button type="button" className="case-card-photo case-card-photo-button" onClick={() => onOpenGallery(entry)} aria-label={`Смотреть фотографии ${entry.name.value}, ${entry.photos.length}`}>{image}</button>
      : entry.page || compact ? <a className="case-card-photo" href={href} aria-label={`Смотреть ${entry.name.value}`}>{image}</a> : <div className="case-card-photo">{image}</div>}
    <div className="case-card-copy">
      <p className="eyebrow">{entry.city.value} · {entry.format.value}</p>
      <h3>{entry.page || compact ? <a href={href}>{entry.name.value}</a> : entry.name.value}</h3>
      {!compact && entry.address && <p className="case-card-location">{entry.address.value}</p>}
      {!compact && <p className="small">{entry.summary.value}</p>}
      {(entry.model || entry.page || compact || onOpenGallery) && <div className="case-card-foot">
        {entry.model && <a href={`/products/${entry.model.family}/`}>Sanremo {entry.model.value}{entry.groups ? ` · ${entry.groups.value} гр.` : ""}</a>}
        {onOpenGallery && <button type="button" className="case-card-gallery-link" onClick={() => onOpenGallery(entry)}>Смотреть фото · {entry.photos.length}</button>}
        {(entry.page || compact) && <a className="link-arrow" href={href}><CardAction>{entry.page ? "Смотреть историю" : "Все проекты"}</CardAction></a>}
      </div>}
    </div>
  </article>;
}
