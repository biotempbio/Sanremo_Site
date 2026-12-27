import rawCases from "@/data/cases.json";

export type Sourced<T> = { value: T; source: string };
export type CasePhoto = Sourced<string> & { alt?: string; width?: number; height?: number };
export type SanremoCase = {
  slug: string;
  name: Sourced<string>;
  format: Sourced<string>;
  city: Sourced<string>;
  address?: Sourced<string>;
  website?: Sourced<string>;
  model?: Sourced<string> & { family: string };
  groups?: Sourced<number>;
  traffic?: Sourced<string>;
  milkShare?: Sourced<string>;
  baristas?: Sourced<number>;
  reason?: Sourced<string>;
  quote?: Sourced<string>;
  networkSize?: Sourced<string>;
  summary: Sourced<string>;
  story?: Sourced<string>[];
  photos: CasePhoto[];
  order: number;
  cover: string;
  page?: boolean;
};

export const sanremoCases = (rawCases as unknown as SanremoCase[]).sort((a, b) => a.order - b.order);
export const detailedCases = sanremoCases.filter((entry) => entry.page && entry.story);
export const casesForFamily = (family: string) => sanremoCases.filter((entry) => entry.model?.family === family);
export const caseHref = (entry: SanremoCase) => entry.page ? `/cases/${entry.slug}/` : `/cases/#${entry.slug}`;

/** A family-only project remains linked to its family when the exact model is unknown. */
export function caseModelHref(entry: SanremoCase) {
  const model = entry.model;
  if (!model) return "/products/";
  const name = model.value.trim().toLowerCase();
  if (model.family === "d8" && name === "d8") return "/products/d8/d8/";
  if (model.family === "d8" && name === "d8 pro") return "/products/d8/d8-pro/";
  if (model.family === "zoe" && name === "zoe competition") return "/products/zoe/zoe-competition/";
  if (model.family === "cafe-racer" && (name === "café racer" || name === "café racer renegade")) return "/products/cafe-racer/cafe-racer/";
  return `/products/${model.family}/`;
}
