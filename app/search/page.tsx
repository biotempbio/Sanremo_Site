import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "@/app/components/Chrome";
import { Crumbs } from "@/app/components/Bits";
import { models, modelPath, money } from "@/lib/catalog";
import { modelSearchImage } from "@/lib/product-search";
import { shopProducts } from "@/lib/shop-catalog";
import { rows as parts } from "../parts/sections";
import SearchClient from "./SearchClient";

export const metadata: Metadata = pageMetadata("/search/", {title:"Поиск по сайту Sanremo",description:"Найдите кофемашину, кофемолку или раздел сайта Sanremo по названию и характеристикам.",robots:{index:false,follow:true}});
const rows = [
  {title:"Кофемолка Sanremo X-One",kind:"Кофемолка",href:"/products/x-one/",image:"/photo/official/x-one.webp",terms:"x1 x-one xone x one кофемолка кофемолки nero white белая чёрная санремо sanremo три бункера взвешивание зерна",summary:"Три бункера для трёх сортов зерна; Nero и White, цена и наличие."},
  ...models.map(model=>({
    title:`Sanremo ${model.name}`,kind:"Кофемашина",href:modelPath(model),image:modelSearchImage(model),
    terms:`${model.slug} ${model.slug.replaceAll("-","")} кофемашина кофемашины ${model.slug==="f18-sb"?"single boiler":""} ${model.slug==="d8"?"one":""}`,
    summary:"Исполнения, характеристики, цена и наличие.",
  })),
  ...shopProducts().map(s=>({
    title:s.name,kind:"Исполнение",href:s.url,image:s.image,terms:"",codes:[s.code,s.article],
    summary:`${money(s.price)} · ${s.free>0?"В наличии":"Под заказ"} · ${s.article}`,
  })),
  {title:"Кофемолки Sanremo",kind:"Раздел",href:"/products/grinders/",image:"/photo/official/x-one.webp",terms:"кофемолка кофемолки xone x-one x1 grinder",summary:"Раздел кофемолок Sanremo."},
];
export default function SearchPage(){return <><Header/><Crumbs items={[{href:"/",label:"Главная"},{label:"Поиск"}]}/><main className="wrap section-tight"><header className="site-search-header"><p className="eyebrow">Каталог и разделы</p><h1>Поиск по сайту</h1></header><SearchClient items={rows} partCodes={parts.flatMap(p=>p.article ? [p.code,...p.article.split(/[,;/]/).map(a=>a.trim())] : [p.code])}/></main><Footer/></>}
