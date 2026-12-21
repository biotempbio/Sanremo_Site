const aliases = new Map(Object.entries({
  санремо:"sanremo", д8:"d8", ф18:"f18", про:"pro", зое:"zoe", зоя:"zoe", zoey:"zoe",
  компетишн:"competition", компакт:"compact", сап:"sap", сед:"sed", мб:"mb", сб:"sb",
  кафе:"cafe", рейсер:"racer", рэйсер:"racer", опера:"opera", ю:"you", икс:"x", уан:"one",
}));
function tokens(value) {
  return value.toLowerCase().replace(/ё/g,"е").replace(/é/g,"e")
    .replace(/(сан|san)[ -]+(ремо|remo)/g,"$1$2").replace(/([дdфf])[- ]+(8|18)/g,"$1$2")
    .split(/[^а-яa-z0-9]+/).filter(Boolean).map(t=>aliases.get(t) ?? t);
}
export function matches(query, text) {
  const words = tokens(text);
  const keys = tokens(query).filter(t=>!["купить","цена","цены","стоимость","в","наличии"].includes(t));
  return keys.length > 0 && keys.every(k=>words.some(w=>w===k || (k.length>=3 && w.startsWith(k))));
}

// A base code may cover several revisions. Only pass known prefixes to the parts search.
export function partLookup(query, codes) {
  const key = query.trim().toUpperCase();
  if (!key) return "";
  return codes.some(code=>code.toUpperCase()===key || (/^\d{8}$/.test(key) && code.toUpperCase().startsWith(key))) ? key : "";
}
