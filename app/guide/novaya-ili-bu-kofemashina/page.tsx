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
    <SeoUpgradeBlock path={path} includeIntro={false}/>
   </article>
   <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(article)}}/>
  </main><Footer/></>;
}
