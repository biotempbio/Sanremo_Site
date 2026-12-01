export const ARENZA_PARTNER_TOKEN = process.env.NEXT_PUBLIC_ARENZA_PARTNER_TOKEN?.trim() ?? "";
export const ARENZA_SCRIPT_URL = "https://arenza.ru/arenza-partner-widget.min.js";
export const ARENZA_CALCULATOR_URL = ARENZA_PARTNER_TOKEN
  ? `/arenza-calculator.html?partner_token=${encodeURIComponent(ARENZA_PARTNER_TOKEN)}` : "";
