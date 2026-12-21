import type { PartRow } from "./PartsClient";
export function matchesPart(part: PartRow, query: string): boolean;
export function detailForRequest(part: PartRow | undefined, query: string, node: string, symptom: string): string;
export function exactPartCode(part: PartRow, query: string): boolean;
export function unverifiedPart(parts: PartRow[], query: string, node: string): PartRow | undefined;
