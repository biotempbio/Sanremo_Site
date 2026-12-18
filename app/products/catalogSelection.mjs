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

export function initialGroup(items, slug) {
  const available = items.filter(item => item.free > 0);
  const groups = (available.length ? available : items)
    .map(item => item.groups).filter(value => value !== null);
  const standard = slug === "you" ? 1 : 2;
  return groups.includes(standard) ? standard : groups.length ? Math.min(...groups) : null;
}

export function preferred(pool, slug) {
  // Keep the usual showroom choices within each stock tier.
  const stocked = pool.filter(item => item.free > 0);
  const ample = stocked.filter(item => item.free >= 3);
  const choices = ample.length ? ample : stocked.length ? stocked : pool;
  return choices.find(item => slug === "d8" && item.code === "194570" && item.free > 0)
    ?? choices.find(item => /ч[её]рн|black/i.test(item.color ?? ""))
    ?? choices[0];
}

export function preferredGrinder(variants) {
  return variants.find(item => item.availability === "in_stock" || item.availability === "limited") ?? variants[0];
}
