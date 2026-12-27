// Zoe manual 81003016, p. 19, distance A. A specific SKU may need an individual measurement.
export function cupFit(clearance, cup, scale, stand) {
  const values = [clearance, cup, scale, stand];
  if (values.some(s => !/^\d{1,3}([.,]\d)?$/.test(s))) return null;
  const [height, vessel, platform, riser] = values.map(s => Math.round(Number(s.replace(",", ".")) * 10));
  if (!height || !vessel) return null;
  return (height - vessel - platform - riser) / 10;
}
