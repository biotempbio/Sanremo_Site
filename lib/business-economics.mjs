/** @param {string} text */
function number(text) {
  if (typeof text !== "string" || !/^\d+(?:[.,]\d+)?$/.test(text.trim())) return NaN;
  return Number(text.trim().replace(",", "."));
}

// Limits reject accidental exponents, negative inputs and implausibly large entries.
const limits = {
  cupsPerDay: [1, 100000], daysPerYear: [1, 366], doseGrams: [0.1, 1000], beansPerKg: [0, 1000000],
  milkShare: [0, 100], milkMl: [0, 10000], milkPerLiter: [0, 1000000], otherPerCup: [0, 1000000],
  pricePerCup: [0, 1000000], lossPercent: [0, 100], commissionPercent: [0, 100], fixedPerMonth: [0, 1000000000], machineKwhPerDay: [0, 100000],
  electricityPerKwh: [0, 100000], servicePerYear: [0, 1000000000], installation: [0, 1000000000],
  otherInvestment: [0, 1000000000],
};

/**
 * Constant annual sales and costs; all amounts are customer-entered cash-flow assumptions.
 * Tax, financing, depreciation, inflation, salvage and working capital are outside the model.
 * @param {number} machinePrice
 * @param {Record<string, string>} fields
 */
export function businessEconomics(machinePrice, fields) {
  if (!Number.isFinite(machinePrice) || machinePrice <= 0 || machinePrice > 1000000000) {
    return { error: "Выберите кофемашину с указанной ценой." };
  }
  const values = Object.fromEntries(Object.keys(limits).map(key => [key, number(fields[key])]));
  for (const [key, [min, max]] of Object.entries(limits)) {
    const value = values[key];
    if (!Number.isFinite(value) || value < min || value > max) {
      return { error: "Заполните все поля допустимыми неотрицательными числами. Если расходов нет, укажите 0.", field: key };
    }
  }
  const v = values;
  if (![v.cupsPerDay, v.daysPerYear].every(Number.isInteger)) {
    return { error: "Чашки в день и рабочие дни в году должны быть целыми числами." };
  }
  const cupsPerYear = v.cupsPerDay * v.daysPerYear;
  const coffeePerCup = v.doseGrams * v.beansPerKg / 1000;
  const milkPerCup = v.milkShare / 100 * v.milkMl * v.milkPerLiter / 1000;
  const ingredientPerCup = (coffeePerCup + milkPerCup) * (1 + v.lossPercent / 100) + v.otherPerCup;
  const commissionPerCup = v.pricePerCup * v.commissionPercent / 100;
  const contributionPerCup = v.pricePerCup - ingredientPerCup - commissionPerCup;
  const energyPerYear = v.machineKwhPerDay * v.electricityPerKwh * v.daysPerYear;
  const machineOperatingPerYear = energyPerYear + v.servicePerYear;
  const annualFixed = machineOperatingPerYear + v.fixedPerMonth * 12;
  const totalOperatingPerYear = (ingredientPerCup + commissionPerCup) * cupsPerYear + annualFixed;
  const operatingPerCup = totalOperatingPerYear / cupsPerYear;
  const annualCash = cupsPerYear * v.pricePerCup - totalOperatingPerYear;
  const initialMachine = machinePrice + v.installation;
  const investment = initialMachine + v.otherInvestment;
  return {
    cupsPerYear, coffeePerCup, milkPerCup, ingredientPerCup, commissionPerCup, contributionPerCup, operatingPerCup, energyPerYear,
    breakEvenDaily: contributionPerCup > 0 ? Math.ceil(annualFixed / contributionPerCup / v.daysPerYear) : null,
    machineOperatingPerYear, annualCash, investment,
    monthlyCash: annualCash / 12,
    paybackMonths: annualCash > 0 ? investment / (annualCash / 12) : null,
    tco3: initialMachine + machineOperatingPerYear * 3,
    tco5: initialMachine + machineOperatingPerYear * 5,
  };
}
