import type { QuoteItem } from "./quote";

export type LeaseTerms = { advance: string; months: string };
export function parseProposal(hash: string) {
  if (hash.length > 260) return null;
  const match = /^#kp=1\.((?:\d{6}x[1-9]\d{0,2},){0,19}\d{6}x[1-9]\d{0,2})(?:~(0|[1-9]\d?)?~([1-9]\d{0,2})?)?$/.exec(hash);
  if (!match) return null;
  const items = match[1].split(",").map(row => {
    const [code, count] = row.split("x");
    return {code, quantity:Number(count)};
  });
  const leasing = hash.includes("~");
  if (new Set(items.map(i => i.code)).size !== items.length || (leasing && items.length > 2)) return null;
  return {items, terms: leasing ? {advance:match[2] || "", months:match[3] || ""} : undefined};
}

export function proposalPath(items: QuoteItem[], terms?: LeaseTerms) {
  const hash = "#kp=1." + items.map(i => i.code + "x" + i.quantity).join(",")
    + (terms ? "~" + terms.advance + "~" + terms.months : "");
  return parseProposal(hash) ? "/cart/" + hash : "";
}

export function proposalEvent(source: string, stage: string) {
  const id = Number(process.env.NEXT_PUBLIC_METRIKA_ID);
  if (!id || location.hostname !== "sanremomachines.ru") return;
  try { window.ym?.(id,"params",{ proposal: { [source]: { [stage]: 1 } } }); }
  catch { /* Measurement is optional. */ }
}

export function comparisonPath(codes:string[]) {
  return codes.length>=2 && codes.length<=3 && new Set(codes).size===codes.length &&
    codes.every(code=>/^\d{6}$/.test(code)) ? "/compare/#compare="+codes.join(",") : "";
}

export function selectionPath(code:string) {
  return "/cart/?from=compare#kp=1."+code+"x1";
}

export function proposalOrigin() {
  const source = new URLSearchParams(location.search).get("from");
  return source === "compare" || source === "prices" || source === "chooser" ? source : "shared";
}
