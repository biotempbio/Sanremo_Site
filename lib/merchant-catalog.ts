import {executionModelName} from "./product-execution.mjs";
import { liveSkus, models, skuHeroMedia } from './catalog';
import { skuProductPath, skuSearchDescription } from './product-search';
import { xOneEntries, xOneEntryColor, xOneProductPath, xOneProductImage, X_ONE_SHORT_DESCRIPTION } from './x-one';
import { variantsForImage } from './responsive-images';
import { merchantExclusions, type MerchantFeedProduct } from './merchant-feed-core.mjs';

export type MerchantProduct = MerchantFeedProduct & { categorySlug:string; modelName:string; vendorCode?:string|null; exclusions:string[] };

/** Inventory includes exclusions for internal acceptance; feeds use the same eligibility gate. */
export function merchantCatalog():MerchantProduct[] {
 const modelBySlug = new Map(models.map(model => [model.slug, model]));
 const machines = liveSkus.map(sku => {
  const media = skuHeroMedia(sku), modelName = executionModelName(sku.model,modelBySlug.get(sku.model)?.name ?? sku.modelName,sku.groups);
  return {id:sku.code,groupId:sku.model,title:`Кофемашина Sanremo ${modelName}${sku.groups ? `, ${sku.groups} гр.` : ''} — ${sku.title}`,
   description:skuSearchDescription(sku),url:skuProductPath(sku),image:media.image,imageExact:media.exact,imageWidth:media.width,imageHeight:media.height,
   price:sku.rrp,free:sku.free,reserved:sku.availability==='reserved',vendorCode:sku.vendorCode,mpn:sku.vendorCode && /^[A-Za-z0-9._-]+$/.test(sku.vendorCode) ? sku.vendorCode : null,color:sku.color,size:sku.groups ? `${sku.groups} группы` : null,
   category:'Профессиональное кофейное оборудование > Кофемашины',categorySlug:sku.family==='f18' ? sku.model : sku.family,modelName};
 });
 const grinders = xOneEntries.map(entry => {
  const image = xOneProductImage(entry), media = image ? variantsForImage(image) : undefined;
  return {id:entry.code,groupId:'x-one',title:entry.name,description:X_ONE_SHORT_DESCRIPTION,url:xOneProductPath(entry),image,imageExact:!!image,
   imageWidth:media?.width ?? 0,imageHeight:media?.height ?? 0,price:entry.rrp,free:'inStock' in entry && typeof entry.inStock==='number' ? entry.inStock : 0,
   reserved:entry.availability==='reserved',color:xOneEntryColor(entry),category:'Профессиональное кофейное оборудование > Кофемолки',categorySlug:'grinders',modelName:'X-One'};
 });
 return [...machines,...grinders].map(product => ({...product,exclusions:merchantExclusions(product)}));
}
