import { readFile, writeFile, rename, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export { fetchSnapshot, normalizeExport, sanitize, secondaryProps, modelSlug } from './import-bio-content.mjs';
import { normalizeExport } from './import-bio-content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async name => JSON.parse(await readFile(path.join(root,name),'utf8'));
const number = value => {
  if(typeof value==='number')return value;
  if(typeof value!=='string'||!value.trim())return null;
  const text=value.trim().replace(/[ \u00a0\u202f]/g,'').replace(',','.');
  return /^\d+(?:\.\d+)?$/.test(text)?Number(text):null;
};
const day = value => new Date(new Date(value).getTime()+3*3600_000).toISOString().slice(0,10);
const week = value => { const d=new Date(`${day(value)}T00:00:00Z`);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10); };

export function refreshDue(snapshot, now=new Date(), force='') {
  const clock=new Date(new Date(now).getTime()+3*3600_000);
  const windowOpen=clock.getUTCHours()*60+clock.getUTCMinutes()>=390; // 06:30 Moscow, after the upstream 05:30 snapshot.
  const stockAt=snapshot.stockSyncedAt ?? snapshot.syncedAt;
  const priceAt=snapshot.priceSyncedAt ?? snapshot.syncedAt;
  return {
    stock: ['stock','all'].includes(force) || windowOpen && (!stockAt || day(stockAt)!==day(now)),
    prices: ['prices','all'].includes(force) || windowOpen && (!priceAt || week(priceAt)!==week(now)),
  };
}

/** Update existing public SKUs only. Content, specifications and media remain untouched. */
export function mergeCommercial(snapshot, rawItems, {stock=true,prices=false,dataAsOf,now=new Date()}={}) {
  if (!snapshot.products?.length) throw new Error('No frozen catalog: run the one-time content import first');
  if (!dataAsOf || !Number.isFinite(Date.parse(dataAsOf))) throw new Error('BIO export has no valid X-Data-As-Of');
  if (Date.parse(dataAsOf)>new Date(now).getTime()+3600_000) throw new Error('BIO export timestamp is in the future');
  if (new Date(now).getTime()-Date.parse(dataAsOf)>48*3600_000) throw new Error('BIO export is older than 48 hours');
  if((stock && Date.parse(dataAsOf)<Date.parse(snapshot.stockDataAsOf??snapshot.dataAsOf)) ||
     (prices && Date.parse(dataAsOf)<Date.parse(snapshot.priceDataAsOf??snapshot.dataAsOf))) {
    throw new Error('BIO export predates the last successful data');
  }
  const known=new Set(snapshot.products.map(p=>p.code));
  if(known.size!==snapshot.products.length)throw new Error('Duplicate code in frozen catalog');
  const byCode=new Map();
  for(const raw of rawItems) {
    if(String(raw.brand ?? raw['Бренд'] ?? '').toLowerCase()!=='sanremo')continue;
    const code=String(raw.code ?? raw['Код'] ?? '').trim();
    if(!known.has(code))continue;
    if(byCode.has(code))throw new Error(`Duplicate BIO code: ${code}`);
    byCode.set(code,raw);
  }
  const missing=snapshot.products.filter(p=>!byCode.has(p.code)).map(p=>p.code);
  const coverage={matched:byCode.size,total:known.size,missing};
  if(byCode.size*10<known.size*7) {
    throw new Error(`BIO coverage below 70%: ${byCode.size}/${known.size} known SKUs`);
  }
  let totalStock=0, zeroed=0, largePriceChanges=0;
  const updatedAt=new Date(now).toISOString();
  const products=snapshot.products.map(item=>{
    const raw=byCode.get(item.code), next={...item};
    if(!raw)return item; // Keep values and both original source dates.
    if(stock) {
      const n=number(raw.inStock ?? raw['Остаток']);
      if(!Number.isSafeInteger(n)||n<0)throw new Error(`Missing or invalid stock: ${item.code}`);
      if(item.inStock>0 && n===0)zeroed++;
      next.inStock=n; next.stockDataAsOf=dataAsOf;totalStock+=next.inStock;
    }
    if(prices) {
      const retail=number(raw.priceRUB ?? raw['РРЦРуб']);
      const dealer=number(raw.dilerPriceRUB ?? raw.dealerPriceRUB ?? raw['ДилерскаяЦенаРуб']);
      if(!Number.isFinite(retail)||retail<0||!Number.isFinite(dealer)||dealer<0)throw new Error(`Missing or invalid price: ${item.code}`);
      const rounded=Math.round(retail);
      if((retail>0 && (retail<dealer || !Number.isSafeInteger(rounded) || rounded<1)) || (item.price>0 && retail===0))
        throw new Error(`Unsafe retail price: ${item.code}`);
      next.price=rounded||null;
      if(item.price>0 && Math.abs(next.price-item.price)*10>item.price*3)largePriceChanges++;
      next.priceDataAsOf=dataAsOf;
    }
    return next;
  });
  if(stock&&totalStock===0)throw new Error('BIO export has zero stock across the catalog; previous data retained');
  if(zeroed*10>known.size)throw new Error(`Stock dropped to zero on ${zeroed}/${known.size} SKUs`);
  if(largePriceChanges>=2 && largePriceChanges*10>known.size)
    throw new Error(`Price changes above 30% on ${largePriceChanges}/${known.size} SKUs`);
  const retained={...snapshot};
  delete retained.lastSyncError; delete retained.lastSyncAttempt;
  return {
    ...retained, products, coverage,
    ...(stock?{dataAsOf,syncedAt:updatedAt,stockDataAsOf:dataAsOf,stockSyncedAt:updatedAt}:{}),
    ...(prices?{priceDataAsOf:dataAsOf,priceSyncedAt:updatedAt}:{}),
  };
}

async function atomicJson(name,value) {
  const target=path.join(root,name),temporary=`${target}.${process.pid}.tmp`;
  await mkdir(path.dirname(target),{recursive:true});
  await writeFile(temporary,JSON.stringify(value));await rename(temporary,target);
}

export async function fetchCommercial({key,fetcher=fetch}) {
  // This is the documented BIO export. Other response fields are never merged.
  // No product-card endpoint and no image endpoint is called here.
  const r=await fetcher('https://portal.holdingbio.ru/api/catalog/export?brand=Sanremo',{
    headers:{'X-API-Key':key,Accept:'application/json','Accept-Encoding':'gzip'},signal:AbortSignal.timeout(60_000),
  });
  if(!r.ok)throw new Error(`BIO API returned HTTP ${r.status}`);
  let payload;
  try { payload=await r.json(); } catch { throw new Error('Invalid BIO JSON response'); }
  return {items:normalizeExport(payload),dataAsOf:r.headers.get('X-Data-As-Of')};
}

export function applyCommercialCache(local,cached) {
  if(!local.products?.length)return local;
  const newer=(a,b)=>Number.isFinite(Date.parse(a))&&Date.parse(a)>Date.parse(b??'1970-01-01');
  const stock=newer(cached.stockSyncedAt,local.stockSyncedAt??local.syncedAt);
  const prices=newer(cached.priceSyncedAt,local.priceSyncedAt??local.syncedAt);
  if(!stock&&!prices)return local;
  if(!Array.isArray(cached.products))throw new Error('Invalid commercial cache');
  const map=new Map(cached.products.map(p=>[p.code,p]));
  if(map.size!==cached.products.length||map.size!==local.products.length)throw new Error('Commercial cache SKU coverage changed');
  if(stock&&!Number.isFinite(Date.parse(cached.stockDataAsOf)))throw new Error('Invalid cached stock date');
  if(prices&&!Number.isFinite(Date.parse(cached.priceDataAsOf)))throw new Error('Invalid cached price date');
  const sourceDate=(specific,overall)=>{
    if(specific===undefined)return overall;
    if(!Number.isFinite(Date.parse(specific))||Date.parse(specific)>Date.parse(overall))
      throw new Error('Invalid cached SKU date');
    return specific;
  };
  const products=local.products.map(item=>{
    const row=map.get(item.code);if(!row)throw new Error('Commercial cache is incomplete');
    const next={...item};
    if(stock){if(!Number.isFinite(row.inStock)||row.inStock<0)throw new Error('Invalid cached stock');next.inStock=row.inStock;next.stockDataAsOf=sourceDate(row.stockDataAsOf,cached.stockDataAsOf);}
    if(prices){if(row.price!==null&&(!Number.isFinite(row.price)||row.price<=0))throw new Error('Invalid cached price');next.price=row.price;next.priceDataAsOf=sourceDate(row.priceDataAsOf,cached.priceDataAsOf);}
    return next;
  });
  if(stock&&products.every(p=>p.inStock===0))throw new Error("All-zero commercial cache");
  return {...local,products,
    coverage:coverageFromStock(products,stock?cached.stockDataAsOf:local.stockDataAsOf),
    ...(stock?{dataAsOf:cached.stockDataAsOf,syncedAt:cached.stockSyncedAt,stockDataAsOf:cached.stockDataAsOf,stockSyncedAt:cached.stockSyncedAt}:{}),
    ...(prices?{priceDataAsOf:cached.priceDataAsOf,priceSyncedAt:cached.priceSyncedAt}:{}),
  };
}

function coverageFromStock(products,asOf) {
  const missing=products.filter(p=>p.stockDataAsOf && p.stockDataAsOf!==asOf).map(p=>p.code);
  return {matched:products.length-missing.length,total:products.length,missing};
}

async function restoreSnapshot(local,fetcher=fetch) {
  // Only commercial values are restored. Text/specifications/media stay in the repository.
  try {
    const response=await fetcher('https://sanremomachines.ru/catalog-commercial.json',{signal:AbortSignal.timeout(12_000),cache:'no-store'});
    if(response.ok)return applyCommercialCache(local,await response.json());
  } catch { /* Retain checked-in last successful values if the public cache is unavailable. */ }
  return local;
}

async function main() {
  let snapshot=await restoreSnapshot(await readJson('data/bio-catalog.snapshot.json'));
  const key=process.env.BIO_CATALOG_API_KEY;
  const due=refreshDue(snapshot,new Date(),process.env.BIO_SYNC_FORCE);
  if(snapshot.products?.length && key && (due.stock||due.prices)) {
    try {
      const incoming=await fetchCommercial({key});
      // Validate both requested fields before replacing any local values.
      snapshot=mergeCommercial(snapshot,incoming.items,{...due,dataAsOf:incoming.dataAsOf});
      console.log(`BIO commercial refresh: stock=${due.stock}, prices=${due.prices}, SKUs=${snapshot.products.length}`);
    } catch(error) {
      console.warn(`BIO commercial refresh failed; last successful data retained: ${error.message}`);
      snapshot={...snapshot,lastSyncError:String(error.message),lastSyncAttempt:new Date().toISOString()};
    }
  } else console.log(`BIO commercial refresh: ${!snapshot.products?.length?'frozen snapshot not initialized':!key?'no API key; retained data':'already current for the Moscow refresh window'}`);
  if(snapshot.products?.length) {
    snapshot.coverage??=coverageFromStock(snapshot.products,snapshot.stockDataAsOf);
    if(snapshot.coverage.missing.length) {
      console.warn(`BIO retained previous values for ${snapshot.coverage.missing.length} missing SKUs: ${snapshot.coverage.missing.join(', ')}`);
    }
    await atomicJson('data/bio-catalog.snapshot.json',snapshot);
    await atomicJson('public/catalog-commercial.json',{
      stockDataAsOf:snapshot.stockDataAsOf??snapshot.dataAsOf,stockSyncedAt:snapshot.stockSyncedAt??snapshot.syncedAt,
      priceDataAsOf:snapshot.priceDataAsOf??snapshot.dataAsOf,priceSyncedAt:snapshot.priceSyncedAt??snapshot.syncedAt,
      products:snapshot.products.map(({code,price,inStock,stockDataAsOf,priceDataAsOf})=>({
        code,price,inStock,
        ...(stockDataAsOf!==snapshot.stockDataAsOf?{stockDataAsOf}:{}),
        ...(priceDataAsOf!==snapshot.priceDataAsOf?{priceDataAsOf}:{}),
      })),
    });
    await atomicJson('public/catalog-sync-state.json',{
      dataAsOf:snapshot.stockDataAsOf??snapshot.dataAsOf,syncedAt:snapshot.stockSyncedAt??snapshot.syncedAt,
      stockDataAsOf:snapshot.stockDataAsOf??snapshot.dataAsOf,stockSyncedAt:snapshot.stockSyncedAt??snapshot.syncedAt,
      priceDataAsOf:snapshot.priceDataAsOf??snapshot.dataAsOf,priceSyncedAt:snapshot.priceSyncedAt??snapshot.syncedAt,
      contentImportedAt:snapshot.contentImportedAt??null,received:snapshot.received,published:snapshot.products.length,
      stockedProducts:snapshot.products.filter(p=>p.inStock>0).length,hidden:snapshot.hidden??{},warnings:snapshot.warnings??[],
      coverage:snapshot.coverage,
      ...(snapshot.lastSyncError?{lastSyncError:snapshot.lastSyncError,lastSyncAttempt:snapshot.lastSyncAttempt}:{}),
    });
    // A deployment must retain every frozen local product image; never silently lose them.
    for(const file of new Set(snapshot.products.map(p=>p.imageLocal).filter(Boolean))) {
      await access(path.join(root,'public',file));
    }
  }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(`BIO sync stopped: ${error.message}`);process.exitCode=1;});
