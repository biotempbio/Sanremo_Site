const paths = { home: '/', accessories: '/catalog/accessories/', tempers: '/catalog/espresso/', pitchers: '/catalog/pitchers/', scales: '/catalog/vesy/' };

export function bomberUrl(category = 'home') {
  if (!paths[category]) throw new Error('Unknown accessory category');
  const url = new URL(paths[category], 'https://mhw3-bomber.ru');
  url.searchParams.set('utm_source', 'sanremo');
  url.searchParams.set('utm_medium', 'referral');
  url.searchParams.set('utm_campaign', 'bio_cross');
  return url.href;
}

export function crossLinkParams({ hostname, type, button, marker, href, placement, page }) {
  if (hostname !== 'sanremomachines.ru' || marker !== 'mhw-3bomber') return null;
  if (!((type === 'click' && button === 0) || (type === 'auxclick' && button === 1))) return null;
  let url;
  try { url = new URL(href); } catch { return null; }
  if (url.protocol !== 'https:' || url.hostname !== 'mhw3-bomber.ru') return null;
  if (url.searchParams.get('utm_source') !== 'sanremo' || url.searchParams.get('utm_medium') !== 'referral' || url.searchParams.get('utm_campaign') !== 'bio_cross') return null;
  return { brand: 'MHW-3BOMBER', placement, page, destination: url.href };
}
