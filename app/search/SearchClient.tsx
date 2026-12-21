"use client";

import { useEffect, useMemo, useState } from "react";

import { ResponsivePicture } from "../components/ResponsivePicture";
import { matches, partLookup } from "./match.mjs";

type SearchItem = { codes?:string[]; title: string; kind: string; href: string; image: string | null; terms: string; summary: string };
export default function SearchClient({ items, partCodes }: { items: SearchItem[]; partCodes: string[] }) {
  const [query,setQuery]=useState("");
  useEffect(()=>{setQuery(new URLSearchParams(window.location.search).get("q")??"");},[]);
  const exact=query.trim().toUpperCase();
  const part=partLookup(query,partCodes);
  const found=useMemo(()=>query.trim() ? items.filter(item=>item.codes
    ? item.codes.some(code=>code.toUpperCase()===exact)
    : matches(query,item.title+" "+item.terms)) : [],[items,query,exact]);
  const update=(value:string)=>{setQuery(value);const params=new URLSearchParams(window.location.search);if(value.trim())params.set("q",value);else params.delete("q");window.history.replaceState(null,"",`${window.location.pathname}${params.size?`?${params}`:""}`);};
  return <><label className="field site-search-input"><span>Поиск по сайту</span><input type="search" value={query} onChange={(event)=>update(event.target.value)} placeholder="X-One, D8, кофемолка…" autoComplete="off" /></label>
    {query.trim() ? <p className="small" role="status">Найдено: {found.length + Number(!!part)}</p> : <p className="small">Попробуйте: <button type="button" onClick={()=>update("X-One")}>X-One</button>, <button type="button" onClick={()=>update("кофемолка")}>кофемолка</button>, <button type="button" onClick={()=>update("D8")}>D8</button>.</p>}
    {part && <a className="btn btn-solid" href={`/parts/?q=${encodeURIComponent(part)}`}>Проверить артикул {part}</a>}
    {found.length ? <div className="site-search-results">{found.map((item)=><a href={item.href} key={item.href}>{item.image?<ResponsivePicture src={item.image} width={130} height={90} alt="" />:null}<span><small>{item.kind}</small><strong>{item.title}</strong><em>{item.summary}</em></span></a>)}</div> : query.trim() && !part ? <div className="empty"><h2>Совпадений нет</h2><p>Попробуйте другое название или откройте каталог.</p><a className="btn" href="/products/">Каталог Sanremo</a> <a className="btn" href="/parts/">Поиск запчастей</a></div> : null}
  </>;
}
