import {executionModelName} from "./product-execution.mjs";
import { liveSkus, models, skuHeroMedia } from './catalog';
import { skuProductPath, skuSearchDescription } from './product-search';
import { xOneEntries, xOneEntryColor, xOneProductPath, xOneProductMedia, X_ONE_SHORT_DESCRIPTION } from './x-one';
import { merchantExclusions, type MerchantFeedProduct } from './merchant-feed-core.mjs';

export type MerchantProduct = MerchantFeedProduct & { groups?:number|null; categorySlug:string; modelName:string; vendorCode?:string|null; exclusions:string[] };

/** Inventory includes exclusions for internal acceptance; feeds use the same eligibility gate. */
export function merchantCatalog():MerchantProduct[] {
 const modelBySlug = new Map(models.map(model => [model.slug, model]));
 const machines = liveSkus.map(sku => {
  const media = skuHeroMedia(sku), modelName = executionModelName(sku.model,modelBySlug.get(sku.model)?.name ?? sku.modelName,sku.groups);
  const core = ["d8", "d8-pro", "zoe-competition", "cafe-racer"].includes(sku.model);
  const title = core
   ? [`Кофемашина Sanremo ${modelName}`, sku.groups ? `${sku.groups} гр.` : null, sku.edition !== "Base" ? sku.edition : null, sku.color, sku.groupHeight ? `группа: ${sku.groupHeight.toLocaleLowerCase("ru-RU")}` : null, `арт. ${sku.vendorCode ?? sku.code}`].filter(Boolean).join(", ")
   : `Кофемашина Sanremo ${modelName}${sku.groups ? `, ${sku.groups} гр.` : ''} — ${sku.title}`;
  return {groups:sku.groups,id:sku.code,groupId:sku.model,title,
   description:skuSearchDescription(sku),url:skuProductPath(sku),image:media.image,imageExact:media.exact,imageWidth:media.width,imageHeight:media.height,
   price:sku.rrp,free:sku.free,reserved:sku.availability==='reserved',vendorCode:sku.vendorCode,mpn:sku.vendorCode && /^[A-Za-z0-9._-]+$/.test(sku.vendorCode) ? sku.vendorCode : null,color:sku.color,size:sku.groups ? `${sku.groups} ${sku.groups===1 ? "группа" : "группы"}` : null,
   category:'Профессиональное кофейное оборудование > Кофемашины',categorySlug:sku.family==='f18' ? sku.model : sku.family,modelName};
 });
 const grinders = xOneEntries.map(entry => {
  const media = xOneProductMedia(entry), image = media?.image ?? null;
  return {id:entry.code,groupId:'x-one',title:entry.name,description:X_ONE_SHORT_DESCRIPTION,url:xOneProductPath(entry),image,imageExact:!!image,
   imageWidth:media?.width ?? 0,imageHeight:media?.height ?? 0,price:entry.rrp,free:'inStock' in entry && typeof entry.inStock==='number' ? entry.inStock : 0,
   reserved:entry.availability==='reserved',color:xOneEntryColor(entry),category:'Профессиональное кофейное оборудование > Кофемолки',categorySlug:'grinders',modelName:'X-One'};
 });
 return [...machines,...grinders].map(product => ({...product,exclusions:merchantExclusions(product)}));
}
