const ORDER_SENT_KEY_PREFIX = 'sanremo-shop-order-sent:';
const sentOrders = new Set();
const validGoals = new Set(['shop_cart_add', 'shop_checkout_start', 'shop_order_sent']);

function safeParams(goal, params) {
  const allowed = goal === 'shop_cart_add' ? ['sku', 'quantity'] : ['sku', 'quantity', 'itemCount', 'totalRub'];
  const result = {};
  for (const key of allowed) {
    const value = params?.[key];
    if (key === 'sku' && typeof value === 'string' && /^[A-Za-z0-9._,-]{1,2048}$/.test(value)) result.sku = value;
    if (key === 'quantity' && Number.isSafeInteger(value) && value >= 1 && value <= 1980) result.quantity = value;
    if (key === 'itemCount' && Number.isSafeInteger(value) && value >= 1 && value <= 20) result.itemCount = value;
    if (key === 'totalRub' && Number.isFinite(value) && value >= 0) result.totalRub = value;
  }
  return result;
}

/** Send a commerce goal with a strict payload allowlist. Never throws into the purchase flow. */
export function trackShopGoal({ hostname, counterId, ym, goal, params = {}, requestId, sessionStorage }) {
  try {
    if (hostname !== 'sanremomachines.ru' || !Number.isSafeInteger(counterId) || counterId <= 0
      || typeof ym !== 'function' || !validGoals.has(goal)) return false;
    const clean = safeParams(goal, params);
    if (!clean.sku || !clean.quantity) return false;
    if (goal === 'shop_order_sent') {
      if (typeof requestId !== 'string' || !/^[A-Za-z0-9._-]{1,128}$/.test(requestId)) return false;
      const key = `${ORDER_SENT_KEY_PREFIX}${requestId}`;
      if (sentOrders.has(key)) return false;
      try {
        if (sessionStorage?.getItem(key) === '1') return false;
      } catch { /* session storage may be disabled */ }
    }
    ym(counterId, 'reachGoal', goal, clean);
    if (goal === 'shop_order_sent') {
      const key = `${ORDER_SENT_KEY_PREFIX}${requestId}`;
      sentOrders.add(key);
      try { sessionStorage?.setItem(key, '1'); } catch { /* in-memory dedupe still applies */ }
    }
    return true;
  } catch { return false; }
}
