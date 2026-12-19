export function equipmentCost(price: number | undefined, count: string):
  { state: "quantity" | "quote" } | { state: "ready"; total: number };
export function packageCost(lines: { price: number | undefined; quantity: string }[]): ReturnType<typeof equipmentCost>;
