/** @param {string} text */
function whole(text) {
  return typeof text === 'string' && /^\d+$/.test(text) ? Number(text) : NaN;
}

/** @param {string[]} fields */
export function peakLoad(fields) {
  const [minutes, milk, black] = fields.map(whole);
  if (!(minutes >= 1 && minutes <= 60))
    return { error: "Укажите интервал от 1 до 60 целых минут." };
  if (![milk, black].every(value => value >= 0 && value <= 9999))
    return { error: "Введите целое число от 0 до 9 999 для каждого вида напитков." };
  const total = milk + black;
  if (!total) return { error: "Для расчёта нужен хотя бы один напиток." };
  return { total, seconds: minutes * 60 / total, hourly: total * 60 / minutes, milkShare: milk * 100 / total };
}

/** @param {number} machine @param {number} grinder @param {string[]} fields */
export function openingBudget(machine, grinder, fields) {
  if (![machine, grinder].every(p => Number.isFinite(p) && p > 0))
    return { error: "Запросите цену комплекта у дилера." };
  const extras = fields.filter(value => value !== "").map(whole);
  if (extras.some(v => !(v >= 0 && v <= 999999999)))
    return { error: "Введите каждую сумму в целых рублях от 0 до 999 999 999." };
  const subtotal = extras.reduce((acc, v) => acc + v, 0);
  return { subtotal, total: machine + grinder + subtotal, missing: fields.length - extras.length };
}

/** Three-year cash costs, excluding residual value and financing.
 * @param {number} price @param {string[]} fields */
export function ownershipCost(price, fields) {
  if (!Number.isSafeInteger(price) || price <= 0 || fields.length !== 5)
    return { error: "Выберите кофемашину с ценой." };
  const numbers = fields.map(whole);
  if (numbers.some((value, i) => fields[i] !== "" && !(value >= 0 && value <= 999999999)))
    return { error: "Укажите целые суммы от 0 до 999 999 999 ₽." };
  const [install, annual, monthly, repair, oldAnnual] = numbers;
  const estimate = price + (install || 0) + 3 * (annual || 0) + 36 * (monthly || 0);
  const missing = fields.slice(0, 3).filter(v => v === "").length;
  const keep = Number.isFinite(repair) && Number.isFinite(oldAnnual) ? repair + 3 * oldAnnual : null;
  return { estimate, missing, keep, difference: !missing && keep !== null ? estimate - keep : null };
}
