export type ShopGoal = 'shop_cart_add' | 'shop_checkout_start' | 'shop_order_sent';
export type ShopGoalParams = { sku?: string; quantity?: number; itemCount?: number; totalRub?: number };
export function trackShopGoal(args: {
  hostname: string;
  counterId: number;
  ym?: (...args: unknown[]) => void;
  goal: ShopGoal;
  params?: ShopGoalParams;
  requestId?: string;
  sessionStorage?: Pick<Storage, 'getItem' | 'setItem'>;
}): boolean;
