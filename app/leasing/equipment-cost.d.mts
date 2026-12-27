export function equipmentCost(price: number | undefined, count: string):
  { state: "quantity" | "quote" } | { state: "ready"; total: number };
export function packageCost(lines: { price: number | undefined; quantity: string }[]): ReturnType<typeof equipmentCost>;
export function budgetLeasePath(machine: string, quantity: string, grinder: string, mills: string): string;
export function budgetSelection(params: URLSearchParams, options: import("@/lib/leasing-options").LeasingModelOption[]):
  { sku: string; grinder: string; quantity: string; mills: string } | null;
export function leasePreferences(total: number, percent: string, months: string): string;
export function openingLease(items: {code:string; price:number; quantity:number; include:boolean}[]): {href:string; total:number} | null;
export function singleBudgetQuantity(params: URLSearchParams, options: import("@/lib/leasing-options").LeasingModelOption[]): string | null;
