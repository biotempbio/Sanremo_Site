// Display only. The structured article is already shown in a separate column.
// Match the exact catalogue triple so a corrected feed supersedes this review.
// 169700: Café Racer 2025 p.9 pos.21 vs 12/2021 p.17 pos.21. No assumed interchangeability.
// 197467: F18 MB p.25 pos.18. 10216476 is listed separately on code 169861.
// 202157: KR11A3600000 belongs to row 202156; do not infer an alternate.
// 202171 and 208888 have truncated suffixes; 199441 and 169893 mix Latin/Cyrillic A.
const reviewed = new Map([
  // Zoe 83002001, 09/2016, p.20 pos.22. Model-level guide only.
  ["202351", ["10003172", "Соединительная трубка-перемычка Sanremo, арт. 10003172", "Трубка-перемычка между группами Sanremo Zoe SAP 2GR (схема 09/2016)"]],
  ["169700", ["10122522", "Панель 3-кнопочная с дисплеем, арт.10112522", "Трёхкнопочная панель с дисплеем для Café Racer. Сверьте версию по схеме перед заказом."]],
  ["197467", ["10302184B", "Клапан электромагнитный, 3-х ходовой, Sanremo , арт.10216476", "Трёхходовой электромагнитный клапан Sanremo"]],
  ["202157", ["KR11A3000000", "Гайка паровой трубки для D8, Sanremo, арт. KR11A3600000"]],
  ["202171", ["KR11A6000002", "Паровая трубка: трубка с шарнирным соединением и две насадки (1.3 мм и 1.5 мм), Sanremo, арт. KR11A6"]],
  ["208888", ["KR12A3000000", "Комплект запасных частей для обновления (или замены) ручки парового клапана, Sanremo, арт. KR12A3000"]],
  ["199441", ["10122050А", "Монофазный переключатель, Sanremo, арт.10122050A"]],
  ["169893", ["10502020А", "Тефлоновая прокладка, Sanremo, арт.10502020A"]],
]);

export function verifiedPartName({code, article, name}) {
  const match = reviewed.get(code);
  if (!match || article !== match[0] || name !== match[1]) return name;
  return match[2] ?? name.split(", арт.")[0];
}
