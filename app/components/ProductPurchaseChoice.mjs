/**
 * @param {import("@/lib/shop-catalog").ShopProduct[]} items
 * @param {string} code
 */
export function stockChoice(items, code) {
  const selected = items.find(row => row.code === code);
  if (!selected || selected.free > 0) return null;
  const parse = row => new URL(row.url, "https://sanremomachines.ru");
  const source = parse(selected);
  const groups = source.searchParams.get("groups");
  // A different model is a comparison candidate only when the group count matches.
  const rank = row => parse(row).pathname === source.pathname ? 0 : 1;
  return items.filter(row =>
    row.code !== code && row.free > 0 && row.price > 0 &&
    row.url.startsWith("/products/") &&
    parse(row).searchParams.get("groups") === groups && (groups || !rank(row))
  ).sort((a,b) => rank(a) - rank(b)
    || Math.abs(a.price - selected.price) - Math.abs(b.price - selected.price)
    || a.code.localeCompare(b.code))[0] ?? null;
}
