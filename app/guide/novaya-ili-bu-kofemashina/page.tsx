import type { Metadata } from 'next';
import { Header, Footer } from '@/app/components/Chrome';
import { Crumbs } from '@/app/components/Bits';
import { SeoUpgradeBlock } from '@/app/components/SeoUpgrade';
import { seoUpgradeContent } from '@/lib/seo-upgrade-content';
import { pageMetadata } from '@/lib/page-metadata';
import { articleSchema, jsonLd } from '@/lib/seo';
const path = '/guide/novaya-ili-bu-kofemashina/';
const entry = seoUpgradeContent[path];
export const metadata: Metadata = pageMetadata(path, {title:entry.title,description:entry.description});
export default function NewOrUsedGuide(){
 const article = {...articleSchema(entry.h1 ?? entry.title,entry.description,path),datePublished:undefined,dateModified:undefined};
 return <><Header active="/guide/"/><Crumbs items={[{href:'/',label:'Главная'},{href:'/guide/',label:'Как выбрать'},{label:'Новая или б/у'}]}/>
  <main className="wrap section guide-page guide-long">
   <article className="prose"><header><p className="eyebrow">Покупка и запуск кофейной станции</p><h1>{entry.h1 ?? entry.title}</h1><p className="lead">{entry.intro}</p></header>
    <section id="replacement">
     <h2>Ремонт или замена старой кофемашины</h2>
     <p>Разберите последнюю загруженную смену. Если очередь возникла из-за поломки, узнайте у сервиса цену ремонта и срок поставки детали. Если даже исправная машина не успевала за заказами, проверьте, где задержка — на помоле, проливе или взбивании молока.</p>
     <ol>
      <li><strong>На время ремонта.</strong> Запросите <a href="/parts/">запчасти по модели</a> и уточните, возможна ли работа с подменной машиной. Отдельно оцените число смен без кофе.</li>
      <li><strong>Перед заменой.</strong> Сверьте ширину и глубину стойки, подключение и доступ для обслуживания. Воспроизведите на новой машине заказы за <a href="/guide/kofemashina-dlya-kofejni/#peak-load">самые загруженные 15 минут</a>.</li>
      <li><strong>Перед заказом.</strong> Согласуйте дату демонтажа, установку и пробную смену. Уточните, кто подключит оборудование и настроит помол.</li>
     </ol>
     <p><a href="/guide/kupit-lizing-ili-arenda-kofemashiny/#ownership">Сравнить расходы на три года</a> · <a href="/service/#request">Запросить диагностику</a></p>
    </section>
    <SeoUpgradeBlock path={path} includeIntro={false}/>
   </article>
   <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(article)}}/>
  </main><Footer/></>;
}
