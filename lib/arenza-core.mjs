// Pure integration contracts. Initial draft reviewed with DeepSeek Flash.
export function makeLeasingOrder(items) {
  if (!Array.isArray(items) || !items.length) throw new TypeError('Equipment is required');
  let total = 0;
  let allPriced = true;
  const orderItems = items.map((item) => {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || typeof item.name !== 'string' || !item.name.trim()) throw new TypeError('Equipment identity is required');
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 999) throw new RangeError('Invalid quantity');
    // The provider displays name but hides id in its "Show products" panel.
    const entry = { id: item.id, name: `${item.name} · арт. ${item.id}`, quantity: item.quantity };
    if (item.price == null || item.price === 0) { allPriced = false; return entry; }
    if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0) throw new RangeError('Invalid price');
    const line = Math.round(item.price * 100) * item.quantity;
    if (!Number.isSafeInteger(line) || !Number.isSafeInteger(total + line)) throw new RangeError('Amount overflow');
    total += line;
    return { ...entry, price: item.price };
  });
  return allPriced ? { orderItems, amount: total / 100 } : { orderItems };
}

const ORIGINS = new Set(['https://arenza.ru', 'https://crmpro.arenza.ru']);
export function trustedFrameHeight(event, frames) {
  if (!event || !event.source || !Array.isArray(event.data) || event.data.length !== 2 || event.data[0] !== 'setHeight') return null;
  const height = event.data[1];
  if (typeof height !== 'number' || !Number.isFinite(height) || height < 200 || height > 5000) return null;
  const frame = frames.find((entry) => entry.window === event.source && (entry.opaque === true ? event.origin === 'null' : ORIGINS.has(event.origin) && entry.origin === event.origin));
  return frame ? { frame, height: Math.ceil(height) } : null;
}
