"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import styles from "./Service.module.css";

const d8 = "/documents/d8/81017010-en-ru-r0.pdf";
const pro = "/documents/d8-pro/d8-pro-manual-eng-ru.pdf";
const items = [
  {
    title: "Из группы не идёт вода",
    text: "Укажите, пропала ли подача на одной группе или сразу на всех. Для D8 важны и недавние работы с водопроводом или системой фильтрации.",
    model: "D8", pdf: d8, page: 114,
    categories: [["gidravlika", "Гидравлика"]],
  },
  {
    title: "Вода не нагревается",
    text: "Запишите показания температуры и время с момента включения. В Café Racer одинаковый симптом возможен при неисправности нагревателя или датчика температуры.",
    model: "Café Racer", pdf: "/documents/cafe-racer/instruktsiya-cafe-racer.pdf", page: 60,
    categories: [["nagrev", "Нагреватели"], ["datchiki", "Датчики"]],
  },
  {
    title: "Течёт между рожком и группой",
    text: "Уточните, на какой группе появилась течь и в какой момент. В инструкции Zoe среди возможных причин указаны повреждение уплотнения и неровный край фильтра.",
    model: "Zoe", pdf: "/documents/zoe-competition/81003016-zoe-ru.pdf", page: 45,
    categories: [["uplotneniya", "Уплотнения"], ["gruppa", "Группа и холдеры"]],
  },
  {
    title: "Кофемашина не подаёт пар",
    text: "Сообщите, с какой стороны пропал пар и снижался ли напор постепенно. Для D8 сервис проверит форсунку, каналы подачи и паровой кран.",
    model: "D8", pdf: d8, page: 116,
    categories: [["par", "Паровые краны"]],
  },
  {
    title: "Нет горячей воды для чая",
    text: "Уточните, была ли машина уже прогрета и работали ли группы. На D8 PRO подачу могут ограничивать засор каналов или неисправность электромагнитного клапана.",
    model: "D8 PRO", pdf: pro, page: 138,
    categories: [["klapany", "Клапаны"]],
  },
  {
    title: "На дисплее аварийный код",
    text: "Для D8 PRO перепишите код AL с цифрами. Отметьте, на одной группе мигают индикаторы или на всех сразу. Это поможет сервису определить, какой узел проверить.",
    model: "D8 PRO", pdf: pro, page: 139,
    categories: [],
  },
] as const;

const DiagnosisContext = createContext<{
  select: (title: string) => void;
  symptom: string;
  change: (symptom: string) => void;
  topic: number;
  setTopic: (topic: number) => void;
} | null>(null);

export function useDiagnosis() {
  const value = useContext(DiagnosisContext);
  if (!value) throw new Error("Missing DiagnosisProvider");
  return value;
}

export function DiagnosisProvider({ children }: { children: ReactNode }) {
  const [symptom, change] = useState("");
  const [topic, setTopic] = useState(0);
  const [last, setLast] = useState("");
  function select(title: string) {
    const notes = last && (symptom === last || symptom.startsWith(last + "\n"))
      ? symptom.slice(last.length).replace(/^\n/, "") : symptom;
    change([title, notes].filter(Boolean).join("\n"));
    setTopic(0);
    setLast(title);
  }
  return <DiagnosisContext.Provider value={{ select, symptom, change, topic, setTopic }}>{children}</DiagnosisContext.Provider>;
}

export function Diagnosis() {
  const { select } = useDiagnosis();
  return <section className={`wrap section-tight ${styles.diagnosis}`} id="diagnosis">
    <h2>Что случилось с кофемашиной?</h2>
    <p>Выберите симптом, чтобы добавить его в обращение. Укажите свою модель в форме. Если мастер уже определил неисправность, откройте раздел запчастей и сверьте артикул по схеме.</p>
    <div className={styles.symptoms}>
      {items.map(({ title, text, model, pdf, page, categories }) =>
        <details key={title}>
          <summary>{title}</summary>
          <p>{text}</p>
          <div className={styles.references}>
            <a href={pdf + "#page=" + page}>Инструкция {model}, стр. {page}</a>
            {categories.map(([slug, label]) => <a key={slug} href={`/parts/${slug}/`}>{label}</a>)}
          </div>
          <a className="btn" href="#request" onClick={() => select(title)}>Добавить в обращение</a>
        </details>
      )}
    </div>
  </section>;
}
