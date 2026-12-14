"use client";

import { useEffect, useMemo, useState } from "react";
import { matchingExecutions, type Execution } from "./catalogSelection.mjs";
import SkuImage from "../components/SkuImage";
import { formatPrice, pluralize, stockSummary } from "@/lib/format";

export interface CatalogRow {
  href?: string;
  executions: Execution[];
  lineup: boolean;
  modelName: string;
  kind?: "grinder";
  stockText?: string;
  stockStatus?: "in_stock" | "limited" | "on_order" | "reserved";
  slug: string;
  name: string;
  family: string;
  familyName: string;
  familyTagline: string;
  architecture: string;
  scenarios: string[];
  version: string | null;
  groups: number[];
  heights: string[];
  options: string[];
  colors: { name: string; hex: string }[];
  priceFrom: number | null;
  priceTo: number | null;
  stockUnits: number;
  stockExecutions: number;
  skuCount: number;
  heroColor: string | null;
  heroImage: string | null;
  volumeBands: string[];
}

const PRICE_BANDS = [
  { id: "p1", label: `до ${formatPrice(450_000)}`, min: 0, max: 450_000 },
  { id: "p2", label: `${formatPrice(450_000)} — ${formatPrice(700_000)}`, min: 450_000, max: 700_000 },
  { id: "p3", label: `${formatPrice(700_000)} — ${formatPrice(1_000_000)}`, min: 700_000, max: 1_000_000 },
  { id: "p4", label: `от ${formatPrice(1_000_000)}`, min: 1_000_000, max: Infinity },
];

function architectureLabel(value: string) {
  return value === "Single boiler или мультибойлер" ? "Одно- или мультибойлер" : value;
}

function toggle(list: string[], v: string) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export default function CatalogClient({
  rows,
  bands,
}: {
  rows: CatalogRow[];
  bands: { id: string; label: string }[];
}) {
  const [groups, setGroups] = useState<string[]>([]);
  const [families, setFamilies] = useState<string[]>([]);
  const [arch, setArch] = useState<string[]>([]);
  const [scen, setScen] = useState<string[]>([]);
  const [opts, setOpts] = useState<string[]>([]);
  const [vol, setVol] = useState<string[]>([]);
  const [price, setPrice] = useState<string[]>([]);
  const [stockOnly, setStockOnly] = useState(false);
  const [sort, setSort] = useState("lineup");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [urlReady, setUrlReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const read = (key: string) => params.getAll(key).flatMap((value) => value.split(",")).filter(Boolean);
    setFamilies(read("family")); setGroups(read("groups")); setArch(read("architecture"));
    setScen(read("scenario")); setOpts(read("option")); setVol(read("flow"));
    setPrice(read("price").filter((id) => PRICE_BANDS.some((b) => b.id === id))); setStockOnly(params.get("stock") === "1");
    const requestedSort = params.get("sort") || "lineup";
    setSort(["lineup", "price-asc", "price-desc", "stock", "name"].includes(requestedSort) ? requestedSort : "lineup");
    setUrlReady(true);
  }, []);

  useEffect(() => {
    if (!urlReady) return;
    const params = new URLSearchParams();
    const write = (key: string, values: string[]) => values.forEach((value) => params.append(key, value));
    write("family", families); write("groups", groups); write("architecture", arch);
    write("scenario", scen); write("option", opts); write("flow", vol); write("price", price);
    if (stockOnly) params.set("stock", "1");
    if (sort !== "lineup") params.set("sort", sort);
    window.history.replaceState(null, "", `${window.location.pathname}${params.size ? `?${params}` : ""}${window.location.hash}`);
  }, [urlReady, families, groups, arch, scen, opts, vol, price, stockOnly, sort]);

  const allFamilies = useMemo(
    () => [...new Map(rows.map((r) => [r.family, r.familyName])).entries()],
    [rows]
  );
  const allArch = useMemo(() => [...new Set(rows.map((r) => r.architecture))], [rows]);
  const allScen = useMemo(() => [...new Set(rows.flatMap((r) => r.scenarios))], [rows]);
  const allOpts = useMemo(() => [...new Set(rows.flatMap((r) => r.options))].sort(), [rows]);
  const allGroups = useMemo(
    () => [...new Set(rows.flatMap((r) => r.groups))].sort((a, b) => a - b),
    [rows]
  );

  const expanded = Boolean(groups.length || opts.length || stockOnly || price.length || families.length || arch.length || scen.length || vol.length);
  const filtered = useMemo(() => {
    const bands = PRICE_BANDS.filter((band) => price.includes(band.id));
    const out = rows.filter((r) =>
      (!families.length || families.includes(r.family)) &&
      (!arch.length || arch.includes(r.architecture)) &&
      (!scen.length || r.scenarios.some((s) => scen.includes(s))) &&
      (!vol.length || r.volumeBands.some((v) => vol.includes(v)))
    ).flatMap((r): CatalogRow[] => {
      if (!expanded) return r.lineup ? [r] : [];
      const matches = matchingExecutions(r.executions, { groups, options: opts, stockOnly, bands });
      const sku = matches[0];
      if (!sku) return [];
      // A filtered card offers one exact execution, including its stock and colour.
      return [{
        ...r,
        href: `/products/${r.family}/${r.slug}/?sku=${encodeURIComponent(sku.code)}${sku.groups ? "&groups=" + sku.groups : ""}`,
        name: r.slug === "d8" && sku.groups === 1 ? "D8 ONE" : r.modelName,
        heroImage: sku.image,
        groups: sku.groups ? [sku.groups] : [],
        options: sku.options,
        priceFrom: sku.rrp || null,
        stockUnits: sku.free,
        stockExecutions: 0,
        colors: sku.free && sku.color && sku.colorHex ? [{ name: sku.color, hex: sku.colorHex }] : [],
      }];
    });
    const cmp: Record<string, (a: CatalogRow, b: CatalogRow) => number> = {
      lineup: () => 0,
      "price-asc": (a, b) => (a.priceFrom ?? 0) - (b.priceFrom ?? 0),
      "price-desc": (a, b) => (b.priceFrom ?? 0) - (a.priceFrom ?? 0),
      stock: (a, b) => b.stockUnits - a.stockUnits,
      name: (a, b) => a.name.localeCompare(b.name, "ru"),
    };
    return [...out].sort(cmp[sort]);
  }, [rows, families, groups, arch, scen, opts, vol, price, stockOnly, sort, expanded]);

  const active =
    families.length + groups.length + arch.length + scen.length + opts.length + vol.length +
    price.length + (stockOnly ? 1 : 0);

  const reset = () => {
    setFamilies([]); setGroups([]); setArch([]); setScen([]);
    setOpts([]); setVol([]); setPrice([]); setStockOnly(false);
  };

  const sortOptions = <>
    <option value="price-asc">Цена: по возрастанию</option>
    <option value="lineup">Порядок линейки</option>
    <option value="price-desc">Цена: по убыванию</option>
    <option value="stock">Сначала склад в Москве</option>
    <option value="name">По названию</option>
  </>;

  return (
    <div className="catalog-layout">
      <div className="catalog-mobile-toolbar">
        <button type="button" className="catalog-filter-toggle" aria-expanded={filtersOpen} aria-controls="catalog-filters" onClick={() => setFiltersOpen(!filtersOpen)}>Фильтры{active ? ` (${active})` : ""}<span aria-hidden="true">{filtersOpen ? "−" : "+"}</span></button>
        <label className="catalog-mobile-sort"><span className="sr-only">Сортировка</span><select aria-label="Сортировка" value={sort} onChange={(e) => setSort(e.target.value)}>{sortOptions}</select></label>
      </div>
      <aside id="catalog-filters" className={`filters ${filtersOpen ? "filters-open" : ""}`}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
          <h3 style={{ fontSize: 16 }}>Фильтры</h3>
          {active > 0 && (
            <button className="chip" onClick={reset}>Сбросить · {active}</button>
          )}
        </div>

        <Group title="Семейство">
          {allFamilies.map(([slug, name]) => (
            <Chip key={slug} on={families.includes(slug)} onClick={() => setFamilies(toggle(families, slug))}>{name}</Chip>
          ))}
        </Group>

        <Group title="Количество групп">
          {allGroups.map((g) => (
            <Chip key={g} on={groups.includes(String(g))} onClick={() => setGroups(toggle(groups, String(g)))}>{g} гр.</Chip>
          ))}
        </Group>

        <Group title="Рабочий поток">
          {bands.map((b) => (
            <Chip key={b.id} on={vol.includes(b.id)} onClick={() => setVol(toggle(vol, b.id))}>{b.label}</Chip>
          ))}
        </Group>

        <Group title="Архитектура">
          {allArch.map((a) => (
            <Chip key={a} on={arch.includes(a)} onClick={() => setArch(toggle(arch, a))}>{architectureLabel(a)}</Chip>
          ))}
        </Group>

        <Group title="Сценарий" collapsible count={scen.length}>
          {allScen.map((s) => (
            <Chip key={s} on={scen.includes(s)} onClick={() => setScen(toggle(scen, s))}>{s}</Chip>
          ))}
        </Group>

        <Group title="Опции и исполнение" collapsible count={opts.length}>
          {allOpts.map((o) => (
            <Chip key={o} on={opts.includes(o)} onClick={() => setOpts(toggle(opts, o))}>{o}</Chip>
          ))}
        </Group>

        <Group title="Диапазон цен">
          {PRICE_BANDS.map((b) => (
            <Chip key={b.id} on={price.includes(b.id)} onClick={() => setPrice(toggle(price, b.id))}>{b.label}</Chip>
          ))}
        </Group>

        <Group title="Наличие">
          <Chip on={stockOnly} onClick={() => setStockOnly(!stockOnly)}>Только на складе в Москве</Chip>
        </Group>

      </aside>

      <div>
        <div className="catalog-results-toolbar">
          <p className="small" style={{ margin: 0 }}>
            {expanded ? <>Найдено моделей: <b>{filtered.length}</b> из {rows.length}</> : <>Линейки: <b>{filtered.length}</b></>}
            {groups.length > 0 && <span> · Группы: {groups.join(", ")}</span>}
          </p>
          <label className="field catalog-desktop-sort" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ margin: 0 }}>Сортировка</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ minWidth: 210, minHeight: 42 }}>
              {sortOptions}
            </select>
          </label>
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <h3>Под эти условия подходящих моделей не найдено</h3>
            <p className="small" style={{ maxWidth: "48ch", margin: "10px auto 18px" }}>
              Снимите часть фильтров или измените параметры в подборщике.
            </p>
            <button className="btn" onClick={reset}>Сбросить фильтры</button>
          </div>
        ) : (
          <div className="grid g3">
            {filtered.map((r, index) => (
              <article className="card catalog-card" key={r.slug}>
                <a className="card-visual catalog-card-visual" href={r.href ?? `/products/${r.family}/${r.slug}/`} aria-label={`Открыть ${r.name}`}>
                  <SkuImage src={r.heroImage} alt={`Sanremo ${r.name}`} groups={r.groups[0]} color={r.heroColor} fit="cover" eager={index < 3} />
                </a>
                <div className="card-body">
                  <h3><a href={r.href ?? `/products/${r.family}/${r.slug}/`}>{r.name}</a></h3>
                  <p className="small catalog-card-description">{r.familyTagline}</p>
                  <div className="chips catalog-card-tags">
                    {r.kind === "grinder" ? <span className="tag">Кофемолка</span> : <span className="tag">{r.groups.join("/")} гр.</span>}
                    {r.kind !== "grinder" ? <span className="tag">{architectureLabel(r.architecture)}</span> : null}
                    {r.options.slice(0, 2).map((o) => <span className="tag" key={o}>{o}</span>)}
                  </div>
                  {r.colors.length > 0 && (
                    <div className="swatches catalog-card-colors">
                      {r.colors.slice(0, 8).map((c) => (
                        <i className="swatch" key={c.name} style={{ background: c.hex }} title={c.name} />
                      ))}
                      <span className="tiny">{r.colors.length} {pluralize(r.colors.length, "цвет", "цвета", "цветов")}{r.kind === "grinder" ? "" : " в наличии"}</span>
                    </div>
                  )}
                  <div className="card-foot catalog-card-foot">
                    <p className="catalog-card-price">{!r.href && <span className="price-from">от </span>}<span className="price num">{r.priceFrom ? formatPrice(r.priceFrom) : "Цена по запросу"}</span></p>
                    <div className="catalog-card-availability">
                      <i className={`dot ${r.stockStatus ? `st-${r.stockStatus}` : r.stockUnits >= 3 ? "st-in_stock" : r.stockUnits ? "st-limited" : "st-on_order"}`} aria-hidden="true" />
                      <div><span>{r.stockText ?? stockSummary(r.stockUnits)}</span>
                        {r.stockUnits >= 3 && r.stockExecutions > 0 ? <small>{r.stockExecutions} {pluralize(r.stockExecutions, "исполнение", "исполнения", "исполнений")}</small> : null}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

function Group({ title, children, collapsible = false, count = 0 }: { title: string; children: React.ReactNode; collapsible?: boolean; count?: number }) {
  if (collapsible) return <details className="filter-group filter-group-collapsible">
    <summary>{title}{count > 0 ? ` · ${count}` : ""}<span aria-hidden="true">⌄</span></summary>
    <div className="chips">{children}</div>
  </details>;
  return (
    <div className="filter-group">
      <h4>{title}</h4>
      <div className="chips">{children}</div>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="chip" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}
