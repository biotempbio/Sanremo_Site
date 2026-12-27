// Zoe manual 81003016, p. 19. Width X of the two-group versions.
export const zoeWidths = { compact: 530, competition: 720 };

export function grinderSpace(counter, reserve, grinder) {
  const values = [counter, reserve, grinder];
  if (!values.every(value => typeof value === "string" && /^\d{1,5}$/.test(value))) return null;
  const [total, margin, mill] = values.map(Number);
  if (total <= margin || !mill) return null;
  const usable = total - margin;
  return Object.entries(zoeWidths).map(([model, body]) => {
    const space = usable - body;
    return { model, body, space, balance: space - mill, total, margin, mill };
  });
}
