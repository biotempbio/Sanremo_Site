"use client";

import { useDiagnosis } from "./Diagnosis";

const topics = [
  ["Ремонт и диагностика", "Что изменилось в работе машины? Укажите, на одной или на всех группах виден симптом."],
  ["Плановое обслуживание", "Укажите число чашек за смену, дату последнего ТО и какие узлы уже обслуживали."],
  ["Декальцинация", "Опишите систему водоподготовки, дату замены картриджа и результаты измерения жёсткости, если они есть."],
  ["Монтаж и подключение", "Укажите число групп, питание на стойке и готовность подвода воды и слива."],
  ["Настройка дозировки", "Укажите группу, кнопку дозировки и желаемый выход напитка."],
] as const;

export default function ServiceTopic() {
  const { topic: index, setTopic: setIndex, symptom, change } = useDiagnosis();
  return <>
    <label className="field" style={{gridColumn:"1 / -1"}}>
      <span>Что нужно сделать</span>
      <select name="task" value={topics[index][0]} onChange={event => setIndex(event.target.selectedIndex)}>
        {topics.map(([title]) => <option key={title}>{title}</option>)}
      </select>
    </label>
    <label className="field" style={{gridColumn:"1 / -1"}}>
      <span>Подробности</span>
      <small aria-live="polite" id="service-hint">{topics[index][1]}</small>
      <textarea name="symptom" value={symptom} onChange={event => change(event.target.value)} aria-describedby="service-hint" rows={3} />
    </label>
  </>;
}
