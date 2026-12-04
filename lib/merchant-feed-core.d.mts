export interface MerchantFeedProduct {
 id:string; groupId:string; title:string; description:string; url:string; image:string|null;
 imageExact:boolean; imageWidth:number; imageHeight:number; price:number; free:number; reserved:boolean;
 mpn?:string|null; color?:string|null; size?:string|null; category:string;
}
export function xmlText(value:unknown):string;
export function merchantExclusions(product:MerchantFeedProduct):string[];
export function googleMerchantXml(products:MerchantFeedProduct[],origin:string):string;
