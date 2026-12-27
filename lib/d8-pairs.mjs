function supplies(text) {
  const v = String(text ?? '').trim().replace(/\s*В$/u, '').replaceAll(' ', '');
  return /^(220|380)(\/(220|380))?$/.test(v) ? v.split('/') : [];
}

// One representative pair per group count. Do not compare "from" prices
// for unrelated finishes, or infer electrical compatibility from power.
export function d8Pairs(items) {
  const eligible = items.filter(s => !s.markdown && s.free > 0 && Number.isFinite(s.rrp)
    && s.rrp > 0 && s.color && s.groupHeight && s.power > 0 && s.vendorCode);
  return [2,3].flatMap(groups => {
    const pool = eligible.filter(s => s.groups === groups);
    const pairs = [];
    for (const base of pool.filter(s => s.model === 'd8')) {
      for (const pro of pool.filter(s => s.model === 'd8-pro')) {
        if (base.color !== pro.color || base.groupHeight !== pro.groupHeight || base.power !== pro.power) continue;
        const common = supplies(base.voltage).filter(v => supplies(pro.voltage).includes(v));
        if (common.length) pairs.push({groups, base, pro, common, delta: pro.rrp - base.rrp});
      }
    }
    return pairs.sort((a,b) => a.base.rrp + a.pro.rrp - b.base.rrp - b.pro.rrp
      || Math.min(b.base.free,b.pro.free) - Math.min(a.base.free,a.pro.free)
      || a.base.code.localeCompare(b.base.code) || a.pro.code.localeCompare(b.pro.code)).slice(0,1);
  });
}
