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
