import { comparisonPath, selectionPath } from "./shared-quote";
import { PDFDocument, PDFString, rgb, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { SITE_EMAIL } from "./site-contact";
import type { QuoteCatalog, QuoteSource, resolveQuote } from "./quote";

const origin = "https://sanremomachines.ru";
const ink = rgb(.08,.14,.13), green = rgb(.09,.31,.23), muted = rgb(.29,.34,.33);
const line = rgb(.81,.85,.83), tint = rgb(.94,.96,.95);
const money = (n: number) => n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }).replace(/\s/g," ") + " руб.";
const date = (iso: string) => iso.slice(0,10).split("-").reverse().join(".");
async function font(weight: number) {
  const response = await fetch("/fonts/quote-" + weight + ".ttf", { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw Error("font");
  return response.arrayBuffer();
}

// Decode one local catalogue image at a time to bound memory on phones.
async function image(doc: PDFDocument, src: string, logo = false) {
  const url = new URL(src, location.origin);
  if (url.origin !== location.origin || !/^\/(photo|brand)\//.test(url.pathname)) throw Error("image");
  const img = new Image();
  img.src = url.href;
  await img.decode();
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, 780 / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.round(img.naturalWidth * ratio);
  canvas.height = Math.round(img.naturalHeight * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("canvas");
  ctx.fillStyle = "white";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return logo ? doc.embedPng(canvas.toDataURL()) : doc.embedJpg(canvas.toDataURL("image/jpeg",.92));
}

function link(doc: PDFDocument, page: PDFPage, uri: string, rect: number[]) {
  const annotation = doc.context.obj({
    Type: "Annot", Subtype: "Link", Rect: rect, Border: [0,0,0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(uri) },
  });
  page.node.addAnnot(doc.context.register(annotation));
}

export async function createQuote(quote: ReturnType<typeof resolveQuote>, catalog: QuoteCatalog, source: QuoteSource, wishes?: string, path?: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(source==="compare" ? "Sanremo — сравнительное предложение" : "Sanremo — коммерческое предложение");
  doc.setAuthor("Sanremo Coffee Machines");
  doc.registerFontkit(fontkit);
  const [regular, bold, logo] = await Promise.all([
    font(400).then(f => doc.embedFont(f)), font(700).then(f => doc.embedFont(f)),
    image(doc, "/brand/sanremo-official-black-v4.svg", true),
  ]);
  const pages = Math.ceil(quote.rows.length/3);
  const today = new Date().toLocaleDateString("ru-RU",{timeZone:"Europe/Moscow"});
  for (let i=0; i<pages; i++) {
    const page = doc.addPage([595,842]);
    const text = (value:string, x:number, y:number, size=10, strong=false, color=ink, alignRight=false, max=515) => {
      const face = strong ? bold : regular;
      const width = face.widthOfTextAtSize(value, size);
      const scale = width > max ? max/width : 1;
      page.drawText(value, {x:alignRight ? x-width*scale : x, y, font:face, size:size*scale, color});
    };
    const rule = (y:number) => page.drawLine({start:{x:40,y},end:{x:555,y},thickness:.7,color:line});
    page.drawImage(logo,{x:40,y:772,width:134,height:33});
    text("ОТ " + today,555,790,10,true,green,true);
    text("Лист " + (i+1) + " из " + pages,555,774,9,false,muted,true);
    rule(753);
    if (source==="compare") {
      const alternatives=quote.rows;
      if (!path || path!==comparisonPath(alternatives.map(p=>p.code)) ||
          alternatives.some(p=>!p.comparison || p.quantity!==1) ||
          new Set(alternatives.map(p=>p.comparison?.slug)).size!==alternatives.length) throw Error("comparison");
      const minimum=Math.min(...alternatives.map(p=>p.price));
      text("Сравнительное предложение",40,712,28,true);
      text("Кофемашины Sanremo",40,688,13,false,green);
      text("Цены на "+date(catalog.priceDate)+"   /   Наличие на "+date(catalog.stockDate),555,688,9,false,muted,true);
      rule(670);
      const step=alternatives.length===2?229:165;
      for(const [index,p] of alternatives.entries()){
        const top=670-step*index;
        const y=top-(step-165)/2;
        const f=p.comparison!;
        const delta=p.price-minimum;
        if(p.image){
          const photo=await image(doc,p.image).catch(()=>null);
          if(photo){
            const box=photo.scaleToFit(122,step-44);
            page.drawImage(photo,{x:40+(122-box.width)/2,y:top-(step+box.height)/2,...box});
          }
        }
        link(doc,page,origin+p.url,[40,top-step+4,166,top-4]);
        text(f.model,178,y-26,17,true,ink,false,200);
        text(money(p.price),555,y-26,16,true,green,true,166);
        text([f.groups+" гр.",f.finish].filter(Boolean).join(" · "),178,y-44,10,false,ink,false,198);
        text(delta?"+ "+money(delta):"Минимальная цена",555,y-44,10,true,green,true,166);
        text("Код "+p.code+(p.article!==p.code?"   /   Арт. "+p.article:""),178,y-60,9,false,muted,false,216);
        text(p.free>0?"В наличии":"Под заказ",555,y-60,10,false,ink,true);
        const facts=[
          ["Система",f.system],
          ["Подключение",f.connection],
          ["Габариты",f.dimensions.includes(" (Ш × Г)")?f.dimensions:f.dimensions.replace(" мм"," мм (Ш × В × Г)")],
        ];
        facts.forEach(([label,value],j)=>{
          text(label,178,y-81-j*15,10,false,muted);
          text(value,273,y-81-j*15,10,true,ink,false,280);
        });
        text("Карточка машины",178,y-141,10,true,green);
        link(doc,page,origin+p.url,[175,y-150,279,y-125]);
        page.drawRectangle({x:376,y:y-151,width:179,height:26,color:tint});
        text("Запросить счёт или лизинг",394,y-141,10,true,green);
        link(doc,page,origin+selectionPath(p.code),[376,y-151,555,y-125]);
        rule(top-step);
      }
      text("Разница указана относительно самой доступной машины в этом сравнении.",40,154,10,false,muted);
      text("Доставку, монтаж и сроки поставки уточнит менеджер.",40,139,10,false,muted);
      text("Открыть сравнение на сайте",40,117,11,true,green);
      link(doc,page,origin+path,[40,110,220,132]);
    } else {
      text("Коммерческое предложение",40,710,29,true);
      text((source==="leasing" || path?.includes("~")) ? "Оборудование для расчёта лизинга" : "Оборудование Sanremo",40,686,13,false,green);
      text("Цены на " + date(catalog.priceDate) + "   /   Наличие на " + date(catalog.stockDate),555,686,9,false,muted,true);
      rule(666);
      const rows = quote.rows.slice(i*3,i*3+3);
      const step = rows.length===1 ? 230 : rows.length===2 ? 180 : 139;
      for (const [j,p] of rows.entries()) {
        const top = 666-step*j, x = rows.length===1 ? 245 : 184;
        if (p.image) {
          const photo = await image(doc,p.image).catch(()=>null);
          if (photo) {
            const box = photo.scaleToFit(x-62,step-34);
            page.drawImage(photo,{x:(x+20-box.width)/2,y:top-(step+box.height)/2,...box});
          }
        }
        const y = top-step/2+39;
        const [model,...details] = p.name.split(" · ");
        text(model,x,y,15,true,ink,false,555-x);
        text([...details,p.specs].filter(Boolean).join("  ·  "),x,y-18,10,false,muted,false,555-x);
        text("Код " + p.code + (p.article!==p.code ? "    /    Арт. "+p.article : ""),x,y-35,9,false,muted,false,555-x);
        text(p.free >= p.quantity ? "В наличии" : "Срок поставки уточнит менеджер",x,y-52,10,true,green);
        text(p.quantity+" шт.  ×  "+money(p.price),x,y-80,11,false,ink,false,150);
        text(money(p.sum),555,y-80,14,true,ink,true,150);
        link(doc,page,origin+p.url,[40,top-step,555,top]);
        rule(top-step);
      }
      const y = 666-step*rows.length-18;
      if (i===pages-1) {
        page.drawRectangle({x:40,y:y-58,width:515,height:58,color:tint});
        text("Итого за оборудование",54,y-34,13,true,green);
        text(money(quote.total),540,y-36,20,true,green,true,270);
        text("Доставка и монтаж рассчитываются отдельно. Наличие и срок поставки подтвердит менеджер.",40,y-82,10,false,muted);
        if((source==="leasing" || path?.includes("~"))) text("Указана стоимость оборудования. График и сумму платежей рассчитывает лизинговая компания.",40,y-99,10,false,muted);
        if (wishes) text(wishes.replace("≈","около").replace("₽","руб.").replace(/\s/g," "),40,y-119,10,true,green);
      } else text("Продолжение на следующем листе",555,y-10,10,false,muted,true);
      if (path) {
        text("Открыть комплект и запросить счёт или лизинг",40,122,11,true,green);
        link(doc,page,origin+path,[40,114,335,138]);
      }
    }
    rule(105);
    text("Обсудить комплектацию и поставку",40,81,13,true);
    text("+7 (495) 363-38-01",40,57,11,true,green);
    text(SITE_EMAIL,202,57,11,true,green);
    text("sanremomachines.ru",555,57,11,true,green,true);
    link(doc,page,"tel:+74953633801",[40,50,157,72]);
    link(doc,page,"mailto:"+SITE_EMAIL,[202,50,365,72]);
    link(doc,page,origin+"/contacts/#request",[425,50,555,72]);
  }
  return new Blob([new Uint8Array(await doc.save())],{type:"application/pdf"});
}
