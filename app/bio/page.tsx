import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { BaristaAccessories } from "../components/BaristaAccessories";

export const metadata: Metadata = pageMetadata("/bio/", { title: "Компания BIO — дистрибьютор Sanremo", description: "Компания BIO — официальный дистрибьютор Sanremo в России. На сайте доступны каталог конфигураций, цены, наличие, дилерская сеть, сервис и запчасти." });

export default function BioPage(){return <><Header/><Crumbs items={[{href:"/",label:"Главная"},{label:"Компания BIO"}]}/><main>
  <section className="section wrap"><div className="sec-head"><div><p className="eyebrow">Официальная поддержка Sanremo в России</p><h1 style={{fontSize:"clamp(34px,4vw,62px)"}}>Компания BIO</h1></div><p className="lead">Помогаем выбрать, запустить и обслуживать профессиональные кофемашины Sanremo: актуальные версии, склад в Москве, дилерская сеть, сервис и запчасти.</p></div>
    <div className="grid g3">{[["Каталог и склад в Москве","Актуальные модели и конфигурации с рекомендованными ценами и доступностью."],["Дилерская сеть","Подготовка площадки, демонстрация, монтаж и запуск через партнёров в регионах."],["Сервис и запчасти","Техническая поддержка и подбор совместимых деталей по модели и серийному номеру."]].map(([a,b])=><div className="card" key={a}><div className="card-body"><h3>{a}</h3><p className="small">{b}</p></div></div>)}</div>
    <div style={{marginTop:30,display:"flex",gap:12,flexWrap:"wrap"}}><a className="btn btn-solid" href="/contacts/">Связаться с BIO</a><a className="btn" href="/dealers/">Найти дилера</a></div>
  </section><BaristaAccessories placement="about" /></main><Footer/></>}
