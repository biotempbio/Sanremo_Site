"use client";

import { useEffect, useRef } from "react";
import { ARENZA_CALCULATOR_URL } from "@/lib/arenza-config";
import { registerArenzaFrame } from "@/lib/arenza-widget";

export function ArenzaCalculator() {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (frame.current) return registerArenzaFrame(frame.current);
  }, []);
  if (!ARENZA_CALCULATOR_URL) return <p>Оставьте заявку, чтобы получить расчёт лизинга.</p>;
  return <div className="arenza-calculator-frame"><iframe ref={frame} id="arenza-calculator" src={ARENZA_CALCULATOR_URL} title="Калькулятор лизинга Аренза" width="100%" height="800" loading="lazy" scrolling="no" sandbox="allow-scripts allow-forms allow-popups" referrerPolicy="strict-origin-when-cross-origin" /></div>;
}
