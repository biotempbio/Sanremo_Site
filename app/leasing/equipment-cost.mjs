/** The equipment subtotal is independent of the partner's payment schedule. */
export function equipmentCost(price, count) {
  if (!/^[1-9]\d{0,2}$/.test(count)) return { state: "quantity" };
  if (!Number.isFinite(price) || price <= 0) return { state: "quote" };
  const total = Math.round(price * 100) * Number(count);
  if (!Number.isSafeInteger(total) || total < 1) return { state: "quote" };
  return { state: "ready", total: total / 100 };
}
