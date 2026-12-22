"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { compareParts } from "./compare";
import { quickCounts } from "./quickCounts";
import { documents } from "@/lib/documents";
import { formatPrice } from "@/lib/format";
import { ARCHIVE_MODELS } from "@/lib/archive-models";
import { LeadForm } from "@/app/components/LeadForm";
import { OfferLink } from "../components/OfferLink";
import { exactPartCode, matchesPart, unverifiedPart, detailForRequest } from "./part-search.mjs";
import { normalizeCatalogSearch } from "@/lib/search-normalization.mjs";

export interface PartRow {
  code: string;
  article: string | null;
  name: string;
  node: string;
  rrp: number;
  stock: number;
  availability: "in_stock" | "limited" | "reserved" | "on_order";
  models: string[];      // названия моделей, к которым подходит
  modelSlugs: string[];
}

const LABEL: Record<PartRow["availability"], string> = {
  in_stock: "В наличии",
  limited: "В наличии",
  reserved: "Зарезервировано",
  on_order: "Под заказ · 6–8 недель",
};

const PAGE = 40;
const normalized = normalizeCatalogSearch;
const symptoms = [
  ["Течёт у рожка", "Укажите, на какой группе видна течь и когда она появляется."],
  ["Нет подачи воды", "Уточните, на одной или на всех группах нет воды."],
  ["Слабый пар", "Укажите, какой паровой кран работает слабее и когда это началось."],
  ["Ошибка на дисплее", "Добавьте код ошибки и текст с дисплея."],
];

type SearchStage = "found" | "empty" | "selected" | "enquiry" | "broadened";

type SearchMiss = "section" | "filters" | "identifier" | "description";

function measureSearch(stage: SearchStage, miss?: SearchMiss) {
  const id = Number(process.env.NEXT_PUBLIC_METRIKA_ID);
  if (!id || location.hostname !== "sanremomachines.ru") return;
  try { window.ym?.(id, "params", { parts_search: { [stage]: 1 }, ...(miss ? { parts_miss: { [miss]: 1 } } : {}) }); }
  catch { /* Optional visit parameters must never block a request. */ }
}

export default function PartsClient({
  parts, nodes, models, pageLinks, nodePaths, machinePaths, sectionName, fixedModel, initialFilters, example, comparison,
}: {
  pageLinks?: Record<string, { href: string; page: number }>;
  nodePaths?: Record<string, { name: string; href: string }>;
  machinePaths?: Record<string, string>;
  comparison?: ReturnType<typeof compareParts>;
  example?: { article: string; label: string; tip: string };
  initialFilters: ReturnType<typeof quickCounts>;
  sectionName?: string;
  fixedModel?: string;
  parts: PartRow[];
  nodes: { node: string; count: number }[];
  models: { slug: string; name: string }[];
}) {
  const searchInput = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [node, setNode] = useState("");
  const [model, setModel] = useState(fixedModel ?? "");
  const dialog = useRef<HTMLDialogElement>(null);
  const [request, setRequest] = useState<{ detail: string; machine: string; hint: string; checkFit?: boolean; drawing?: string } | null>(null);
  const [sort, setSort] = useState("");
  const [expanded, setExpanded] = useState(false);
  function ask(part?: PartRow, symptom = "", hint = "") {
    measureSearch(part ? "selected" : "enquiry");
    const machine = selected?.name || archive?.name || (part?.models.length === 1 ? part.models[0] : "");
    const checkFit = part?.models.length === 0;
    const detail = [
      checkFit && "Прошу проверить совместимость детали с моей машиной и уточнить срок поставки.",
      detailForRequest(part, archive && !selected ? "" : q, node, symptom),
      part && part.code !== part.article && "Код позиции " + part.code,
      !part && sectionName,
    ].filter(Boolean).join("\n");
    setRequest({ machine, detail, hint, checkFit });
  }
  useEffect(() => {
    if (request && !dialog.current?.open) dialog.current?.showModal();
  }, [request]);
  const [limit, setLimit] = useState(PAGE);

  // The static input accepts typing before React attaches its change handler.
  // Read it before any render can replace the value with the incoming URL query.
  useLayoutEffect(() => {
    const typed = searchInput.current?.value;
    if (!sectionName && location.hash === "#all-parts") {
      try {
        const previous = sessionStorage.getItem("sanremo-parts-once");
        sessionStorage.removeItem("sanremo-parts-once");
        if (!typed && previous) { search(previous); return; }
      } catch { /* The full catalogue is still available. */ }
    }
    if (typed) {
      search(typed);
    } else {
      const requestedQuery = new URLSearchParams(location.search).get("q");
      if (requestedQuery) setQ(requestedQuery);
    }
  }, [sectionName]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedModel = params.get("model");
    if (!fixedModel && requestedModel && models.some((item) => item.slug === requestedModel)) setModel(requestedModel);
    const drawing = !sectionName && documents.find(file => file.id === params.get("drawing") && file.type.endsWith("схема"));
    if (drawing) {
      const options = models.filter(item => drawing.models.includes(item.slug));
      const match = options.find(item => item.slug === requestedModel) ?? (options.length === 1 ? options[0] : undefined);
      setRequest({
        machine: match?.name ?? "",
        detail: "", drawing: drawing.name + "\n" + drawing.href,
        hint: "Добавьте номер позиции и страницу схемы или опишите нужную деталь.",
      });
    }
  }, [models, fixedModel, sectionName]);

  const filtered = useMemo(() => {
    const needle = q.trim();
    return parts.filter((p) => {
      if (node && p.node !== node) return false;
      if (model && !p.modelSlugs.includes(model)) return false;
      if (!needle) return true;
      return matchesPart(p, needle);
    });
  }, [parts, q, node, model]);

  const exact = useMemo(() => q.trim() ? filtered.filter(p => exactPartCode(p, q)) : [], [filtered, q]);

  // Only count catalogue matches outside the current filters. A match does not prove fit.
  const outsideFilters = useMemo(() => {
    if (sectionName || filtered.length || !q.trim() || (!model && !node)) return 0;
    return parts.filter(p => matchesPart(p, q)).length;
  }, [sectionName, filtered, q, model, node, parts]);

  // Count a settled non-empty search, not every intermediate keystroke.
  useEffect(() => {
    if (!q.trim()) return;
    const timer = setTimeout(() => {
      if (filtered.length) measureSearch("found");
      else measureSearch("empty", sectionName ? "section" : outsideFilters ? "filters"
        : /\d{4}/.test(q) ? "identifier" : "description");
    }, 700);
    return () => clearTimeout(timer);
  }, [q, filtered, sectionName, outsideFilters]);

  const shown = useMemo(() => {
    const rows = [...filtered];
    if (sort) rows.sort((a,b) => !a.rrp || !b.rrp
      ? Number(Boolean(b.rrp)) - Number(Boolean(a.rrp))
      : sort === "asc" ? a.rrp - b.rrp : b.rrp - a.rrp);
    return sectionName ? rows : rows.slice(0, limit);
  }, [filtered, sort, limit, sectionName]);
  const selected = models.find(m => m.slug === model);
  function machineList(part: PartRow) {
    if (!part.models.length) return "уточняется";
    const names = selected ? [selected.name, ...part.models.filter(name => name !== selected.name)] : part.models;
    const links = names.map(name => {
      const path = machinePaths?.[name];
      return path
        ? <a key={name} href={path + "#part-" + part.code} aria-label={name + " · " + (part.article || part.code)}>{name}</a>
        : <span key={name}>{name}</span>;
    });
    return <div className="part-machines">
      {links.slice(0, 2)}
      {links.length > 2 && <details><summary>Ещё {links.length - 2}</summary>{links.slice(2)}</details>}
    </div>;
  }

  const archive = model ? undefined : Object.values(ARCHIVE_MODELS).find((item) => normalized(item.name) === normalized(q.trim()));
  useEffect(() => {
    if (!archive || location.hash !== "#archive-request" ||
        new URLSearchParams(location.search).get("q") !== archive.partsQuery) return;
    const frame = requestAnimationFrame(() => document.getElementById("archive-request")?.scrollIntoView({behavior: "instant"}));
    return () => cancelAnimationFrame(frame);
  }, [archive]);

  const candidate = selected && !filtered.length ? unverifiedPart(parts, q, node) : undefined;

  // Static counts are supplied for the default selection, including dedicated model pages.
  const quickFilters = useMemo(() => {
    if (!node && model === (fixedModel ?? "")) return initialFilters;
    return quickCounts(parts.filter(p => (!model || p.modelSlugs.includes(model)) && (!node || p.node === node)));
  }, [model, node, parts, initialFilters, fixedModel]);

  function search(value: string) {
    setQ(value);
    setLimit(PAGE);
    // Drop a stale incoming article without putting free text in the URL.
    const url = new URL(location.href);
    if (url.searchParams.has("q")) {
      url.searchParams.delete("q");
      history.replaceState(history.state, "", url);
    }
  }

  return (
    <div className="parts">
      <div className="part-toolbar" id="all-parts" style={{scrollMarginTop: 140}}>
        <label className="field"><span>Поиск детали</span>
          <input ref={searchInput} value={q} onChange={e => search(e.target.value)}
            placeholder="Артикул или название" /></label>
        <label className="field"><span>Модель</span>
          <select disabled={!!fixedModel} aria-label="Модель кофемашины" value={model} onChange={e => { const value = e.target.value;
            setModel(value);
            setLimit(PAGE);
            const url = new URL(location.href);
            if (value) url.searchParams.set("model", value);
            else url.searchParams.delete("model");
            history.replaceState(history.state, "", url); }}>
            <option value="">Все модели</option>
            {models.map(m => <option key={m.slug} value={m.slug}>{m.name}</option>)}
          </select></label>
        <label className="field"><span>Сортировка</span>
          <select value={sort} onChange={e => { setSort(e.target.value); setLimit(PAGE); }}>
            <option value="">По каталогу</option><option value="asc">Сначала дешевле</option><option value="desc">Сначала дороже</option>
          </select></label>
        <button type="button" className="btn" aria-expanded={expanded} aria-controls="part-options" onClick={() => setExpanded(!expanded)}>Фильтры{node ? " (1)" : ""}</button>
      </div>
      {example && !node && !archive && (!model || fixedModel) && (
        <div className="part-shortcuts" data-example-article={example.article}>
          <span className="small">{fixedModel ? "Пример поиска" : example.tip}</span>
          <button type="button" aria-pressed={q === example.article} onClick={() => search(q === example.article ? "" : example.article)}>
            {example.label} · {example.article}
          </button>
        </div>
      )}
      {!archive && quickFilters.length > 0 && <div className="part-shortcuts" role="group" aria-label="Быстрый поиск по типу детали">
        {quickFilters.map(({label, term, count}) => (
          <button type="button" key={term} aria-pressed={q === term} onClick={() => search(q === term ? "" : term)}>
            {label} <span>{count}</span>
          </button>
        ))}
      </div>}
      {comparison && !q && !node && (!model || fixedModel) && (
        <details className="part-comparison">
          <summary>{comparison.question}</summary>
          <p>{comparison.hint}</p>
          <nav aria-label="Перейти к детали в каталоге">
            {comparison.links.map(item => (
              <a key={item.code} href={`#part-${item.code}`}>{item.label} · {item.article}</a>
            ))}
          </nav>
        </details>
      )}
      <div id="part-options" hidden={!expanded}>
        <label className="field"><span>Узел</span>
          <select onKeyDown={e => { if (e.key === "Escape") { setExpanded(false); document.querySelector<HTMLButtonElement>('[aria-controls="part-options"]')?.focus(); } }} value={node} onChange={e => { setNode(e.target.value); setLimit(PAGE); }}>
            <option value="">Все узлы</option>
            {nodes.map(n => <option key={n.node} value={n.node}>{n.node}</option>)}
          </select></label>
      </div>
      <div>
        <div className="part-summary">
          <span role="status">Найдено позиций: <b>{filtered.length}</b> из {parts.length}{node && ` · ${node}`}</span>
          {(q || node || (!fixedModel && model) || sort) && <button type="button" className="link-arrow" onClick={() => {
            setQ(""); setNode(""); setModel(fixedModel ?? ""); setSort(""); setLimit(PAGE);
            const url = new URL(location.href);
            url.searchParams.delete("model"); url.searchParams.delete("q");
            history.replaceState(history.state, "", url);
          }}>Сбросить</button>}
        </div>

        {selected && !fixedModel && <div className="part-actions">
          <a href={`/documents/?model=${selected.slug}`}>Документы {selected.name} →</a>
          <a href={`/service/?model=${selected.slug}#request`}>Ремонт {selected.name} →</a>
        </div>}
        <details className="part-help">
          <summary>Подобрать по симптому</summary>
          <p className="small">Что происходит с кофемашиной{selected || archive ? ` Sanremo ${selected?.name || archive?.name}` : ""}? Выберите симптом, чтобы заполнить запрос. Специалист уточнит исполнение машины и совместимость детали.</p>
          <div className="part-shortcuts">
            {symptoms.map(([title, hint]) => <button key={title} type="button" aria-haspopup="dialog" onClick={() => ask(undefined, title, hint)}>{title}</button>)}
          </div>
        </details>
        {!!exact.length && !archive && (
          <div className="part-match">
            {filtered.length === 1 ? (
              <>
                <div>
                  <strong>{exact[0].name}</strong>
                  <OfferLink key={exact[0].code} code={exact[0].code} part />
                  <p className="small">Код {exact[0].code} · {exact[0].rrp ? formatPrice(exact[0].rrp) : "Цена по запросу"} · {LABEL[exact[0].availability]}</p>
                </div>
                <button className="btn btn-solid" type="button" aria-haspopup="dialog" onClick={() => ask(exact[0])}>Уточнить совместимость и срок</button>
              </>
            ) : (
              <>
                <p>Найдено несколько позиций. Укажите модель кофемашины, чтобы специалист проверил, какая деталь подходит.</p>
                <button className="btn btn-solid" type="button" aria-haspopup="dialog" onClick={() => ask()}>Помочь с выбором детали</button>
              </>
            )}
          </div>
        )}
        {!exact.length && filtered.length > 0 && !archive && <button className="btn btn-sm" type="button" onClick={() => ask()} style={{ marginBottom: 16 }}>Подобрать деталь по описанию</button>}
        {candidate && selected ? (
          <div className="part-match" data-check-fit={candidate.code}>
            <div>
              <strong>{candidate.name}</strong>
              <p className="small">В каталоге есть деталь с этим номером. Совместимость с Sanremo {selected.name} нужно проверить по серийному номеру машины.</p>
            </div>
            <button type="button" className="btn btn-solid" aria-haspopup="dialog" onClick={() => ask(candidate)}>Проверить совместимость</button>
          </div>
        ) : filtered.length === 0 && !archive ? (
          <div className="empty">
            <h3>{outsideFilters ? "С выбранными фильтрами совпадений нет" : "По этому запросу артикул не найден"}</h3>
            {outsideFilters > 0 && <>
              <p className="small">В других разделах есть совпадения. Перед заказом сверьте совместимость с вашей машиной.</p>
              <button type="button" className="btn" onClick={() => {
                measureSearch("broadened");
                setNode(""); setModel(""); setLimit(PAGE);
                const url = new URL(location.href);
                url.searchParams.delete("model");
                history.replaceState(history.state, "", url);
              }}>Показать без фильтров ({outsideFilters})</button>
            </>}
            <p className="small" style={{ maxWidth: "48ch", margin: "10px auto 18px" }}>
              {sectionName && <><a href="/parts/#all-parts" onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                measureSearch("broadened");
                try { sessionStorage.setItem("sanremo-parts-once", q.trim()); }
                catch { /* No free text in URLs or analytics. */ }
              }}>Поиск по всему каталогу</a>. </>}Попробуйте часть артикула или название узла. Если детали нет в каталоге — пришлите
              модель и описание нужной детали.
            </p>
            <button className="btn btn-solid" type="button" onClick={() => ask()}>Запросить деталь</button>
          </div>
        ) : filtered.length > 0 ? (
          <>
            <div className="table-scroll">
              <table className="data part-list">
                <thead>
                  <tr>
                    <th>Артикул</th>
                    <th>Наименование</th>
                    <th>Узел</th>
                    <th>Совместимость</th>
                    <th className="num">Цена</th>
                    <th>Статус</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => (
                    <tr key={p.code} data-part-code={p.code} id={`part-${p.code}`}>
                      <td data-label="Артикул" className="sku" style={{ fontWeight: 700 }}>
                        <span>{p.article ?? p.code}
                        {p.article && p.code !== p.article && <small style={{display:"block",fontWeight:400}}>Код {p.code}</small>}
                        {pageLinks?.[p.code] && <a style={{display:"flex",alignItems:"center",minHeight:44,fontWeight:500,fontSize:14,fontFamily:"inherit",textDecoration:"underline",textUnderlineOffset:3}} data-drawing-page=""
                          href={pageLinks[p.code].href + "#page=" + pageLinks[p.code].page}
                          target="_blank" rel="noopener noreferrer"
                          aria-label={`Артикул ${p.article} в схеме, страница ${pageLinks[p.code].page} (PDF)`}>
                          Схема · с. {pageLinks[p.code].page}
                        </a>}</span>
                      </td>
                      <td data-label="Деталь">{p.name}</td>
                      <td data-label="Узел" className="tiny">
                        {nodePaths?.[p.code]?.href
                          ? <a className="part-node" href={nodePaths[p.code].href + "#part-" + p.code} aria-label={nodePaths[p.code].name + " · " + (p.article || p.code)}>{nodePaths[p.code].name}</a>
                          : nodePaths?.[p.code]?.name ?? p.node}
                      </td>
                      <td data-label="Модели" className="tiny">{machineList(p)}</td>
                      <td data-label="Цена" className="num">
                        {p.rrp ? formatPrice(p.rrp) : "по запросу"}
                      </td>
                      <td data-label="Статус">
                        <span className="stock-label">
                          <i className={`dot st-${p.availability}`} />
                          {LABEL[p.availability]}
                        </span>
                      </td>
                      <td><button className="link-arrow" type="button" aria-label={`Запросить деталь ${p.article || p.code}`} onClick={() => ask(p)}>Запросить →</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {shown.length < filtered.length && (
              <p style={{ marginTop: 18 }}>
                <button className="btn" onClick={() => setLimit(limit + PAGE)}>
                  Показать ещё {Math.min(PAGE, filtered.length - shown.length)}
                </button>
              </p>
            )}
          </>
        ) : null}

        <div id="archive-request" style={{scrollMarginTop:145}}>{archive && <div className="archive-part-request" style={{ marginTop: filtered.length ? 28 : 0 }}>
          <p className="eyebrow">Архивная модель</p>
          <h2>Запчасти для {archive.name}</h2>
          <p>Деталь подберём по серийному номеру машины. Укажите город и опишите нужный узел — запрос получит сервисная команда.</p>
          <LeadForm form="service" className="archive-part-form" submitLabel="Запросить запчасть">
            <input type="hidden" name="task" value={`Запрос запчасти для ${archive.name}`} />
            <label className="field"><span>Модель</span><input name="model" value={archive.name} readOnly /></label>
            <label className="field"><span>Серийный номер</span><input name="serial" placeholder="С шильдика машины" required /></label>
            <label className="field"><span>Город</span><input name="city" placeholder="Ваш город" required /></label>
            <label className="field"><span>Телефон или e-mail</span><input name="contact" placeholder="Для ответа" required /></label>
            <label className="field archive-part-wide"><span>Какая деталь нужна</span><textarea name="symptom" placeholder="Опишите узел или укажите артикул" required /></label>
            <label className="small archive-part-wide archive-part-consent"><input name="consent" value="yes" type="checkbox" required /><span>Согласен на <a href="/privacy/">обработку персональных данных</a></span></label>
          </LeadForm>
        </div>}</div>
      </div>

      <dialog ref={dialog} className="part-request" aria-labelledby="request-title" onClose={() => setRequest(null)}>
        <button type="button" className="link-arrow" onClick={() => dialog.current?.close()}>Закрыть ×</button>
        <h2 id="request-title">Запрос запчасти</h2>
        {request && <LeadForm form="service" className="archive-part-form" submitLabel="Отправить запрос">
          <input type="hidden" name="task" value="Запрос запчасти" />
          {request.drawing ? <label className="field archive-part-wide">
            <span>{request.drawing.split("\n")[0]}</span>
            <textarea aria-label="Позиция на схеме или описание детали" placeholder="Например, страница 5, позиция 33" required
              value={request.detail} onChange={event => setRequest({...request, detail: event.target.value})} />
            <small>{request.hint}</small>
            <input type="hidden" name="symptom" value={request.drawing + "\nПозиция или описание: " + request.detail} />
          </label> : <label className="field archive-part-wide"><span>Деталь и комментарий</span><textarea name="symptom" defaultValue={request.detail} required />{request.hint && <small>{request.hint}</small>}</label>}
          <label className="field"><span>Модель</span><input name="model" defaultValue={request.machine} placeholder="Укажите модель" required /></label>
          <label className="field"><span>Телефон или e-mail</span><input name="contact" autoCapitalize="none" required /></label>
          <details className="lead-options archive-part-wide" open={request.checkFit || undefined}>
            <summary>Добавить серийный номер и город</summary>
            {request.checkFit && <p className="small">Серийный номер с таблички на корпусе поможет проверить совместимость. Если его нет под рукой, отправьте запрос без номера.</p>}
            <div className="grid g2">
          <label className="field"><span>Серийный номер</span><input name="serial" placeholder="Если известен" /></label>
          <label className="field"><span>Город</span><input name="city" placeholder="Город доставки" /></label>
            </div>
          </details>
          <label className="small archive-part-wide archive-part-consent"><input name="consent" value="yes" type="checkbox" required /><span>Согласен на <a href="/privacy/" target="_blank" rel="noopener">обработку персональных данных</a></span></label>
        </LeadForm>}
      </dialog>
      <style>{`
        .part-match { display:flex; flex-wrap:wrap; align-items:center; gap:16px; padding:18px; margin-bottom:18px; background:var(--gray-bg); overflow-wrap:anywhere }
        .part-match > :first-child { flex:1 1 32ch; min-width:0 }
        .part-match .btn { min-height:44px; height:auto; white-space:normal; max-width:100%; text-align:center }
        .part-shortcuts { display:flex; flex-wrap:wrap; gap:8px }
        .part-shortcuts[data-example-article] { align-items:center; gap:12px; margin-bottom:12px }
        .part-shortcuts button { min-height:44px; padding:8px 14px; border:1px solid var(--line); background:white; color:var(--ink); cursor:pointer; font:600 14px/1.35 var(--sans) }
        .part-shortcuts button span { margin-left:6px; font-weight:400 }
        .part-shortcuts button:is(:hover,[aria-pressed=true]) { background:var(--ink); color:white }
        .part-help { background:var(--gray-bg); padding:0 18px; margin-bottom:16px }
        .part-help summary { display:flex; align-items:center; justify-content:space-between; cursor:pointer; min-height:52px; font-weight:600 }
        .part-help summary::-webkit-details-marker { display:none }
        .part-help summary::after { content:"+"; font-size:22px }
        .part-help[open] summary::after { content:"−" }
        .part-help p { max-width:76ch; margin-bottom:14px }
        .part-help .part-shortcuts { padding-bottom:18px }
        .part-comparison { padding:0 16px; margin:16px 0; background:var(--gray-bg) }
        .part-comparison summary { cursor:pointer; padding:14px 0; font-weight:600 }
        .part-comparison p { margin:0; max-width:76ch }
        .part-comparison nav { display:flex; flex-wrap:wrap; gap:0 24px; padding:6px 0 10px }
        .part-comparison a { display:flex; align-items:center; min-height:44px; overflow-wrap:anywhere; color:var(--forest); font-weight:600 }
        .part-machines span { display:block }
        .part-machines summary { cursor:pointer; padding:6px 0 }
        .part-machines a,.part-node { display:flex; align-items:center; color:var(--forest); text-decoration:underline; text-underline-offset:3px; padding-block:4px }
        @media(max-width:980px) { .part-machines a,.part-machines summary,.part-node { min-height:44px } }
        .part-list tr[id] { scroll-margin-top:155px }
        .part-list tr:target { outline:2px solid var(--forest); outline-offset:-2px }
        .part-toolbar { display:grid; grid-template-columns: 2fr 1.5fr 1fr auto; gap:14px; align-items:end; margin:24px 0 16px }
        .part-toolbar .field, .parts select { min-width:0; width:100% }
        .part-summary { display:flex; flex-wrap:wrap; gap:12px; align-items:center; margin:16px 0; font-size:14px }
        .part-request { width:min(600px,94vw); margin:auto; padding:clamp(18px,3vw,34px); border:0; max-height:90dvh; overscroll-behavior:contain }
        .part-request::backdrop { background:#091e1aca }
        .part-request h2 { font-size:clamp(25px,4vw,36px); margin-top:14px }
        .part-request textarea { min-height:82px }
        .part-actions { display:flex; flex-wrap:wrap; gap:0 24px; margin-bottom:12px }
        .part-actions a { display:inline-flex; align-items:center; min-height:44px; font-weight:600 }
        .parts button.link-arrow { min-height:44px; cursor:pointer }
        @media(max-width:980px) {
          .part-toolbar { grid-template-columns:repeat(2,minmax(0,1fr)) }
          .parts table.part-list { display:block; min-width:0 }
          .part-list thead { position:absolute; width:1px;height:1px;overflow:hidden;clip-path:inset(50%) }
          .part-list tbody,.part-list tr { display:block }
          .part-list tr { padding:12px; border-bottom:2px solid var(--line) }
          .parts table.part-list td { display:block; padding:6px; border:0; white-space:normal; overflow-wrap:anywhere; text-align:left }
          .parts table.part-list td[data-label] { display:grid; grid-template-columns:84px minmax(0,1fr); gap:8px }
          .part-list td[data-label]::before { content:attr(data-label); font:400 12px/1.5 var(--sans); color:var(--muted) }
        }
        @media(max-width:580px) { .part-toolbar label:nth-child(-n+2) { grid-column:1/-1 } }
        .archive-part-request { padding: clamp(22px,3vw,38px); background: var(--gray-bg); border-top: 3px solid var(--ink); }
        .archive-part-request h2 { margin: 8px 0 10px; }
        .archive-part-request>p:not(.eyebrow) { max-width: 56ch; }
        .archive-part-form { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 18px; margin-top: 24px; }
        .archive-part-form .archive-part-wide { grid-column: 1/-1; }
        .archive-part-consent { display: flex; align-items: flex-start; gap: 10px; }
        .archive-part-consent input { width: 18px; min-height: 18px; margin-top: 3px; }

        @media (max-width: 580px) { .archive-part-form { grid-template-columns: minmax(0,1fr); } }
      `}</style>
    </div>
  );
}
