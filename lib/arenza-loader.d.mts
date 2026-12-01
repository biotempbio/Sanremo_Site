export function createArenzaLoader<T extends { init: (...args: never[]) => unknown }>(options: {
  getSDK: () => T | undefined;
  document: Document;
  timers: Pick<Window, "setTimeout" | "clearTimeout">;
  src: string;
  timeout?: number;
}): () => Promise<T>;
