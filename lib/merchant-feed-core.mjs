export const xmlText = (value) => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

/** Shared conservative gate: sellable stock and a measured, exact execution photo. */
export function merchantExclusions(product) {
  const reasons = [];
  if (!Number.isFinite(product.price) || product.price <= 0) reasons.push('missing_price');
  if (!Number.isFinite(product.free) || product.free <= 0) reasons.push('not_in_stock');
  if (product.reserved) reasons.push('reserved');
  if (!product.image || !product.imageExact) reasons.push('missing_exact_photo');
  else if (!Number.isFinite(product.imageWidth) || !Number.isFinite(product.imageHeight) || product.imageWidth < 300 || product.imageHeight < 400) reasons.push('photo_too_small');
  return reasons;
}

export function googleMerchantXml(products, origin) {
  const home = new URL(origin);
  if (home.protocol !== 'https:' || home.username || home.password) throw new Error('HTTPS shop origin required');
  const seen = new Set();
  const items = products.filter(product => merchantExclusions(product).length === 0).map(product => {
    if (!product.id || seen.has(product.id)) throw new Error('Duplicate or empty product ID');
    seen.add(product.id);
    const url = new URL(product.url, home), image = new URL(product.image, home);
    if (url.origin !== home.origin || image.origin !== home.origin || url.hash) throw new Error('Product and image must belong to this shop');
    const tag = (name, value) => value === undefined || value === null || value === '' ? '' : `      <g:${name}>${xmlText(value)}</g:${name}>\n`;
    return `    <item>\n${tag('id', product.id)}${tag('item_group_id', product.groupId)}${tag('title', product.title)}${tag('description', product.description)}${tag('link', url.href)}${tag('image_link', image.href)}${tag('price', `${product.price.toFixed(2)} RUB`)}${tag('availability', 'in_stock')}${tag('condition', 'new')}${tag('brand', 'Sanremo')}${tag('mpn', product.mpn)}${tag('color', product.color)}${tag('size', product.size)}${tag('product_type', product.category)}    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n    <title>Sanremo в России</title>\n    <link>${xmlText(home.origin + '/')}</link>\n    <description>Кофемашины и кофемолки Sanremo в наличии</description>\n${items.join('\n')}\n  </channel>\n</rss>\n`;
}
