/**
 * Three consecutive 5-minute windows, counted by completed menu items ordered.
 * @param {string[][]} rows [all cups, milk cups] for each window
 * @param {string} staff
 */
export function rushTest(rows, staff) {
  if (!/^[1-9]$/.test(staff)) return { error: "Укажите число бариста от 1 до 9." };
  if (rows.length !== 3 || rows.some(row => row.length !== 2 || row.some(value => !/^\d{1,3}$/.test(value)))) {
    return { error: "Укажите в каждой ячейке целое число от 0 до 999. Если заказов не было, поставьте 0." };
  }
  const windows = rows.map(([cups, milk]) => ({ cups: Number(cups), milk: Number(milk) }));
  const invalid = windows.findIndex(row => row.milk > row.cups);
  if (invalid !== -1) return { error: `В строке «${invalid * 5}–${invalid * 5 + 5} мин» молочных напитков больше, чем всех чашек.` };
  const total = windows.reduce((n, row) => n + row.cups, 0);
  if (!total) return { error: "Добавьте хотя бы один напиток." };
  const milk = windows.reduce((n, row) => n + row.milk, 0);
  const busiest = Math.max(...windows.map(row => row.cups));
  const peakMilk = Math.max(...windows.map(row => row.milk));
  const peakWindows = windows.flatMap((row, index) => row.cups === busiest ? [`${index * 5}–${index * 5 + 5}`] : []);
  return {
    total, milk, busiest, peakWindows, peakMilk,
    interval: 900 / total,
    peakInterval: 300 / busiest,
    staffSeconds: 300 * Number(staff) / busiest,
    milkInterval: peakMilk ? 300 / peakMilk : null,
  };
}
