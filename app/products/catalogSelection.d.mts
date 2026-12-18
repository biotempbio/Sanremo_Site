export type Execution = {
  code: string;
  groups: number | null;
  options: string[];
  free: number;
  rrp: number;
  image: string | null;
  color: string | null;
  colorHex: string | null;
};
export function matchingExecutions(executions: Execution[], filters: {
  groups: string[];
  options: string[];
  stockOnly: boolean;
  bands: {min: number; max: number}[];
}): Execution[];

type Choice = Pick<Execution, "code" | "groups" | "free" | "color">;
export function initialGroup(items: Choice[], slug: string): number | null;
export function preferred<T extends Choice>(pool: T[], slug: string): T | undefined;
export function preferredGrinder<T extends { availability: string }>(variants: T[]): T;
