import { Question, faqSchema, jsonLd } from "@/lib/seo";

export function RelatedReading() {
  return <section className="guide-related" aria-label="Продолжить выбор">
    <h2>Следующий шаг</h2>
    <div className="grid g3">
      <a href="/choose/">Подобрать версию по задаче →</a>
      <a href="/guide/linejki-sanremo/">Сравнить линейки Sanremo →</a>
      <a href="/dealers/">Найти дилера в регионе →</a>
    </div>
  </section>;
}

export function FaqBlock({ questions, title = "Частые вопросы", schema = true, openCount = 0 }: { openCount?: number; questions: (Question & { actionHref?: string; actionLabel?: string })[]; title?: string; schema?: boolean }) {
  return <section className="guide-faq" aria-label={title || "Частые вопросы"}>
    {title ? <h2>{title}</h2> : null}
    {questions.map(({ question, answer, actionHref, actionLabel }, index) => <details key={question} open={index < openCount}>
      <summary>{question}</summary><p>{answer}{actionHref ? <> <a href={actionHref}>{actionLabel ?? "Оставить заявку"} →</a></> : null}</p>
    </details>)}
    {schema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(questions)) }} /> : null}
  </section>;
}
