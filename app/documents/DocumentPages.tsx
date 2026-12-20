import styles from "./DocumentPages.module.css";

// Physical PDF pages (1-based), which can differ from the printed page numbers.
const sections: Record<string, [string, number][]> = {
  "/documents/zoe-compact/82006001-zoe-compact-impaginato.pdf": [["Гидравлика", 27], ["Взрыв-схема Compact 2GR", 28]],
  "/documents/zoe-competition/83003000a-zoe-competition-ricambi-12-2021.pdf": [["Группа и холдеры", 27]],
  "/documents/opera/83010001b-libretto-ricambi-opera-12-21.pdf": [["Варочная группа", 36]],
  "/documents/d8/83011300-esplosi-d8.pdf": [["Указатель узлов", 2], ["Паровой кран", 12]],
  "/documents/cafe-racer/83012001c-libretto-ricambi-cafe-racer-12-2021.pdf": [["Варочная группа", 47]],
  "/documents/zoe/libretto-ricambi-zoe-83002001-old.pdf": [["Варочная группа", 22]],
  "/documents/f18-mb/vzryv-shema-f18-mb.pdf": [["Варочная группа F18 MB", 42]],
  "/documents/f18-sb/vzryv-shema-f18-sb.pdf": [["Варочная группа F18 SB", 38]],
  "/documents/zoe/81002005-utente-zoe-tall-russo-en.pdf": [["Подключение воды", 7]],
  "/documents/zoe-competition/81003003-libr-utente-zoe-competition-tall-russo.pdf": [["Zoe Competition Tall на русском", 6]],
  "/documents/zoe-competition/81003016-zoe-ru.pdf": [["Подключения", 25], ["Электроподключение", 27]],
  "/documents/f18-mb/81014003a-libro-utente-f18-rus.pdf": [["Подключение F18 MB", 29]],
  "/documents/d8/81017010-en-ru-r0.pdf": [["Инструкция D8 на русском", 61], ["Подключения", 84], ["Электроподключение", 86]],
  "/documents/d8-pro/d8-pro-manual-eng-ru.pdf": [["Инструкция D8 PRO на русском", 72], ["Подключения", 94]],
  "/documents/f18-sb/f18sb-elettronica-ru-12-2021.pdf": [["Программирование F18 SB", 3]],
  "/documents/opera/opera.pdf": [["Настройка доз Opera", 47]],
  "/documents/you/you-eng.pdf": [["Подключение воды (EN)", 65]],
  "/documents/zoe-compact/zoe-compact.pdf": [["Руководство на английском", 10]],
  "/documents/cafe-racer/instruktsiya-cafe-racer.pdf": [["Подключение Café Racer", 29]],
};

export function DocumentPages({ href }: { href: string }) {
  const anchors = sections[href];
  if (!anchors) return null;
  return <span className={styles.pages}>{anchors.map(([title, page]) =>
    <a key={page} href={href + "#page=" + page} target="_blank" rel="noopener noreferrer">{title} · стр. {page}</a>
  )}</span>;
}
