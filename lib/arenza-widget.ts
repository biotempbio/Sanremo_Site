import { ARENZA_PARTNER_TOKEN, ARENZA_SCRIPT_URL } from "./arenza-config";
import { trustedFrameHeight, type LeasingOrder } from "./arenza-core.mjs";
import { createArenzaLoader } from "./arenza-loader.mjs";

export type ArenzaConfig = LeasingOrder & { token: string; orderNumber?: string | number };
type ArenzaSDK = { init: (config: ArenzaConfig) => unknown };
declare global { interface Window { ArenzaPartnerWidget?: ArenzaSDK } }

let loadScript: (() => Promise<ArenzaSDK>) | null = null;
let opening: Promise<void> | null = null;

export function loadArenzaWidget(): Promise<ArenzaSDK> {
  if (typeof window === "undefined") return Promise.reject(new Error("client_only"));
  loadScript ??= createArenzaLoader({ getSDK: () => window.ArenzaPartnerWidget, document, timers: window, src: ARENZA_SCRIPT_URL });
  return loadScript();
}

// A shared activation lock prevents two buttons from initializing the modal at once.
export function openArenzaWidget(order: () => LeasingOrder): Promise<void> | null {
  if (opening) return null;
  opening = (async () => {
    if (!ARENZA_PARTNER_TOKEN) throw new Error("partner_not_configured");
    const sdk = await loadArenzaWidget();
    sdk.init({ token: ARENZA_PARTNER_TOKEN, ...order() });
  })().finally(() => { opening = null; });
  return opening;
}

const frames = new Set<HTMLIFrameElement>();
function receiveHeight(event: MessageEvent) {
  const result = trustedFrameHeight(event, [...frames].map((element) => ({
    element, origin: new URL(element.src).origin, window: element.contentWindow,
    opaque: new URL(element.src).origin === location.origin && new URL(element.src).pathname === "/arenza-calculator.html" && element.hasAttribute("sandbox") && !element.sandbox.contains("allow-same-origin"),
  })));
  if (result) result.frame.element.style.height = `${result.height}px`;
}
export function registerArenzaFrame(element: HTMLIFrameElement) {
  if (frames.size === 0) window.addEventListener("message", receiveHeight);
  frames.add(element);
  return () => {
    frames.delete(element);
    if (frames.size === 0) window.removeEventListener("message", receiveHeight);
  };
}

export function arenzaGoal(name: "arenza_leasing_click" | "arenza_cart_leasing_click" | "arenza_widget_error", params: Record<string, string | number> = {}) {
  if (typeof window === "undefined" || location.hostname !== "sanremomachines.ru") return;
  const id = Number(process.env.NEXT_PUBLIC_METRIKA_ID);
  if (id) window.ym?.(id, "reachGoal", name, params);
}
