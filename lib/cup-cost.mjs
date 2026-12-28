/** Purchase price only. Round currencies once, when rendering the comparison. */
export function purchasePerCup(price, dailySales, workingDays, years) {
  if (!Number.isFinite(price) || price <= 0 ||
      ![dailySales, workingDays, years].every(value => Number.isSafeInteger(value) && value > 0) ||
      workingDays > 366) throw new RangeError("Invalid cup cost inputs");
  return price / (dailySales * workingDays * years);
}
