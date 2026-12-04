import { merchantCatalog } from '@/lib/merchant-catalog';
import { googleMerchantXml } from '@/lib/merchant-feed-core.mjs';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-static';

export function GET() {
 return new Response(googleMerchantXml(merchantCatalog(),SITE_URL),{headers:{'Content-Type':'application/xml; charset=utf-8'}});
}
