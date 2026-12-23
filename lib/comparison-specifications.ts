// Two-group dimensions from the drawings, in width × height × depth order.
// Keep drawing axes separate from the unlabelled triples in the source catalog.
export const comparisonSpecifications: Record<string, { dimensions: string; source: string; control?: string; boiler?: string; temperature?: string; electrical?: string }> = {
  "zoe-competition": { dimensions: "720 × 570 × 524 мм (Ш × В × Г; Tall)", control: "Автоматическая, программируемые дозы", temperature: "Регулируемый прессостат", source: "/documents/zoe-competition/81003016-zoe-ru.pdf" },
  d8: { dimensions: "808 × 500 × 555 мм (Ш × В × Г)", source: "/documents/d8/81017010-en-ru-r0.pdf" },
  "d8-pro": { dimensions: "807 × 496 × 554 мм (Ш × В × Г)", source: "/documents/d8-pro/d8-pro-manual-eng-ru.pdf" },
  "f18-mb": { dimensions: "902 × 526 × 646,5 мм (Ш × В × Г)", source: "/documents/f18-mb/81014003a-libro-utente-f18-rus.pdf" },
  "cafe-racer": { dimensions: "877 × 534 × 702 мм (Ш × В × Г)", source: "/documents/cafe-racer/instruktsiya-cafe-racer.pdf" },
};

// Axes X, Z and Y in the manuals, §3.2.1. Group count selects the drawing column.
export function verifiedCoreDimensions(model: string, groups: number | null, groupHeight: string | null) {
  if (groups === 2 && model === "cafe-racer") {
    return { w: 877, h: 534, d: 702 };
  }
  if (groups === 2 && model === "zoe-competition" && groupHeight === "Высокая") {
    return { w: 720, h: 570, d: 524 };
  }
  if ((groups === 2 || groups === 3) && model === "d8") {
    return { w: groups === 2 ? 808 : 1036, h: 500, d: 555 };
  }
  if ((groups === 2 || groups === 3) && model === "d8-pro") {
    return { w: groups === 2 ? 807 : 1037, h: 496, d: 554 };
  }
  return null;
}
