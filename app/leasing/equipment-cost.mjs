/** The equipment subtotal is independent of the partner's payment schedule. */
export function equipmentCost(price, count) {
  if (!/^[1-9]\d{0,2}$/.test(count)) return { state: "quantity" };
  if (!Number.isFinite(price) || price <= 0) return { state: "quote" };
  const total = Math.round(price * 100) * Number(count);
  if (!Number.isSafeInteger(total) || total < 1) return { state: "quote" };
  return { state: "ready", total: total / 100 };
}

/** Incomplete line items must never look like a complete package price. */
export function packageCost(lines) {
  const amounts = lines.map(({ price, quantity }) => equipmentCost(price, quantity));
  if (amounts.some(item => item.state === "quantity")) return { state: "quantity" };
  if (!amounts.length || amounts.some(item => item.state !== "ready")) return { state: "quote" };
  const cents = amounts.reduce((sum, item) => sum + Math.round(item.total * 100), 0);
  return Number.isSafeInteger(cents) ? { state: "ready", total: cents / 100 } : { state: "quote" };
}

// Share identifiers only. Prices and the selected variants come from the destination catalog.
export function budgetLeasePath(machine, quantity, grinder, mills) {
  const params = new URLSearchParams({ sku: machine, quantity, grinder, mills });
  return "/leasing/?" + params.toString() + "#leasing-calculator";
}

export function budgetSelection(params, options) {
  const sku = params.get("sku");
  const grinder = params.get("grinder");
  const quantity = params.get("quantity");
  const mills = params.get("mills");
  if (![quantity, mills].every(value => /^[1-9]\d?$/.test(value))) return null;
  if (!options.some(option => option.slug !== "x-one" && option.variants.some(v => v.codes.includes(sku)))) return null;
  if (!options.some(option => option.slug === "x-one" && option.variants.some(v => v.codes.includes(grinder)))) return null;
  return { sku, grinder, quantity, mills };
}

// A buyer's preferences, never a quote from the financing partner.
export function leasePreferences(total, percent, months) {
  if (!Number.isFinite(total) || total <= 0) return "";
  const parts = [];
  if (/^(0|[1-9]\d?)$/.test(percent)) {
    const amount = Math.round(total * Number(percent) / 100);
    parts.push(`аванс ${percent}% (≈ ${amount.toLocaleString("ru-RU")} ₽)`);
  }
  if (/^[1-9]\d{0,2}$/.test(months)) parts.push(`срок ${months} мес.`);
  return parts.length ? "Пожелания к расчёту — " + parts.join(", ") : "";
}
