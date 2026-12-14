/** Every active condition must be satisfied by the same execution. */
export function matchingExecutions(executions, { groups, options, stockOnly, bands }) {
  return executions.filter((sku) =>
    (!groups.length || groups.includes(String(sku.groups))) &&
    options.every((option) => sku.options.includes(option)) &&
    (!stockOnly || sku.free > 0) &&
    (!bands.length || (sku.rrp > 0 && bands.some((band) => sku.rrp >= band.min && sku.rrp < band.max)))
  ).sort((a, b) => Number(b.free > 0) - Number(a.free > 0)
    || (a.rrp || Infinity) - (b.rrp || Infinity) || b.free - a.free || a.code.localeCompare(b.code));
}
