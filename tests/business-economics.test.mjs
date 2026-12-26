import test from "node:test";
import assert from "node:assert/strict";
import { businessEconomics } from "../lib/business-economics.mjs";

const fields = {
  cupsPerDay: "100", daysPerYear: "300", doseGrams: "20", beansPerKg: "1000", milkShare: "50",
  milkMl: "200", milkPerLiter: "100", otherPerCup: "5", pricePerCup: "100", lossPercent:"0", commissionPercent:"0", fixedPerMonth: "50000",
  machineKwhPerDay: "10", electricityPerKwh: "5", servicePerYear: "15000", installation: "10000", otherInvestment: "90000",
};

test("Coffee economics: weighted milk cost, cash flow, payback, 3/5-year machine costs", () => {
  const result = businessEconomics(200000, fields);
  assert.equal(result.cupsPerYear, 30000);
  assert.equal(result.coffeePerCup, 20);
  assert.equal(result.milkPerCup, 10);
  assert.equal(result.ingredientPerCup, 35);
  assert.equal(result.operatingPerCup, 56);
  assert.equal(result.contributionPerCup,65);
  assert.equal(result.breakEvenDaily,33);
  assert.equal(result.energyPerYear, 15000);
  assert.equal(result.machineOperatingPerYear, 30000);
  assert.equal(result.monthlyCash, 110000);
  assert.equal(result.investment, 300000);
  assert.equal(result.paybackMonths, 300000 / 110000);
  assert.equal(result.tco3, 300000);
  assert.equal(result.tco5, 360000);
});

test("Break-even and loss do not produce a finite payback; explicit zero and decimal comma supported", () => {
  assert.equal(businessEconomics(200000, { ...fields, pricePerCup: "56" }).paybackMonths, null);
  assert.equal(businessEconomics(200000, { ...fields, pricePerCup: "1" }).paybackMonths, null);
  const result = businessEconomics(100000, { ...fields, milkShare: "0", milkMl: "0", milkPerLiter: "0", doseGrams: "18,5" });
  assert.equal(result.coffeePerCup, 18.5);
  assert.equal(result.milkPerCup, 0);
});

test("Invalid and omitted assumptions are rejected rather than silently treated as zero", () => {
  for (const [key, value] of [["cupsPerDay", "0"], ["cupsPerDay", "2.5"], ["daysPerYear", "367"], ["milkShare", "101"], ["fixedPerMonth", ""], ["beansPerKg", "1e3"], ["servicePerYear", "-1"]]) {
    assert.ok(businessEconomics(200000, { ...fields, [key]: value }).error, key);
  }
  assert.ok(businessEconomics(0, fields).error);
});

test("Losses and payment commission affect margin and break-even",()=>{
 const result=businessEconomics(200000,{...fields,lossPercent:"10",commissionPercent:"5"});
 assert.equal(result.ingredientPerCup,38);assert.equal(result.commissionPerCup,5);assert.equal(result.contributionPerCup,57);assert.equal(result.breakEvenDaily,37);
 assert.equal(businessEconomics(200000,{...fields,pricePerCup:"10"}).breakEvenDaily,null);
});
