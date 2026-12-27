export const carryKey = "sanremo:opening-list:v1";

/**
 * Count only planned purchases. Manual amounts never include the two catalogue rows.
 * @param {number[]} amounts
 * @param {string[]} counts
 * @param {string[]} costs
 * @param {string[]} states
 */
export function openingList(amounts, counts, costs, states) {
  const active = states.map(s => s === "now");
  const quantities = counts.map((v,i) => active[i] ? (/^[1-9]\d?$/.test(v) ? Number(v) : NaN) : 0);
  const values = costs.map((v,i) => active[i+2] ? v.replace(/\s/g,"") : "0");
  const valid = quantities.every(Number.isFinite) &&
    amounts.every((n,i) => !active[i] || (Number.isSafeInteger(n) && n > 0));
  const error = values.some(v => v && !/^\d{1,9}$/.test(v));
  const missing = values.filter(v => v === "").length;
  const [machine,grinder] = amounts.map((v,i) => quantities[i] ? v * quantities[i] : 0);
  const equipment = machine + grinder;
  const subtotal = error ? 0 : values.reduce((sum,v) => sum + Number(v),0);
  const installation = Number(values[3]);
  const otherInvestment = subtotal - installation + grinder;
  const transferable = valid && !error && !missing && quantities[0] === 1 && otherInvestment <= 1e9;
  return {quantities, valid, error, missing, equipment, subtotal, total:equipment + subtotal, values,
    transfer: transferable ? {installation:String(installation),otherInvestment:String(otherInvestment)} : null};
}

/** @param {string | null} raw @param {string[]} codes */
export function readOpeningList(raw, codes) {
  if (!raw) return null;
  try {
    const {code,installation,otherInvestment} = JSON.parse(raw);
    const selected = codes.indexOf(code);
    if (selected < 0 || ![installation,otherInvestment].every(v =>
      typeof v === 'string' && /^\d{1,10}$/.test(v) && Number(v) <= 1e9)) return null;
    return {selected, installation, otherInvestment};
  } catch { return null; }
}
