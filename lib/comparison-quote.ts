import { architectureForModel, kw, modelBySlug, type Sku } from "./catalog";
import { comparisonSpecifications } from "./comparison-specifications";
import { counterMachines } from "./counter-machines";
import { executionModelName } from "./product-execution.mjs";

export function comparisonFacts(s: Sku) {
  const model = modelBySlug(s.model);
  if (!model) return;
  const drawing = s.groups === 2 && (s.model !== "zoe-competition" || s.groupHeight === "Высокая")
    ? comparisonSpecifications[s.model] : undefined;
  const footprint = counterMachines.find(m=>m.slug===s.model && m.groups===s.groups);
  // F18 Single Boiler brochure, p. 4, two and three group drawings.
  const sb = s.model === "f18-sb" && (s.groups === 2 || s.groups === 3)
    ? (s.groups === 2 ? "901" : "1071") + " × 512 × 646,5 мм" : undefined;
  const dimensions = sb ?? drawing?.dimensions.split(" (")[0] ?? (footprint
    ? footprint.width+" × "+footprint.depth+" мм (Ш × Г)" : "Уточнить по исполнению");
  return {
    slug:s.model, model:executionModelName(s.model,model.name,s.groups),
    finish:[s.color,s.edition && s.edition!=="Base" ? s.edition : ""].filter(Boolean).join(" · "),
    groups:s.groups, height:s.groupHeight, dimensions,
    system:architectureForModel(model),
    connection:[s.voltage && s.voltage+" В",s.power && kw(s.power)+" кВт"].filter(Boolean).join(" · ") || "Уточнить",
  };
}
