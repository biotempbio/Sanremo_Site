export type LeasingOrderItem = { id: string; name: string; quantity: number; price?: number | null };
export type LeasingOrder = { orderItems: LeasingOrderItem[]; amount?: number };
export function makeLeasingOrder(items: readonly LeasingOrderItem[]): LeasingOrder;
export function trustedFrameHeight<T extends { origin: string; window: unknown; opaque?: boolean }>(event: { origin: string; source: unknown; data: unknown }, frames: T[]): { frame: T; height: number } | null;
