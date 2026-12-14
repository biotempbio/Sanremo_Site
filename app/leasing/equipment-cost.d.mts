export function equipmentCost(price: number | undefined, count: string):
  { state: "quantity" | "quote" } | { state: "ready"; total: number };
