/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- The table region needs keyboard focus to scroll horizontally. */
import { FaqBlock } from "@/app/components/GuideBlocks";
import { seoUpgradeContent } from "@/lib/seo-upgrade-content";
import styles from "./SeoUpgrade.module.css";

type SeoUpgradeBlockProps = {
  path: string;
  includeIntro?: boolean;
  includeFaq?: boolean;
  openFaqCount?: number;
};

function safeInternalPath(href: string) {
  return href.startsWith("/")
    && !href.startsWith("//")
    && !href.includes("\\")
    && Array.from(href).every((character) => {
      const code = character.codePointAt(0) ?? 0;
      return code >= 0x20 && code !== 0x7f;
    })
    && new URL(href, "https://internal.invalid").origin === "https://internal.invalid";
}

function sectionId(id: string) {
  const safe = id.toLowerCase().replace(/[^a-z0-9а-яё_-]+/gi, "-").replace(/^-+|-+$/g, "");
  return `seo-upgrade-${safe || "section"}`;
}

export function SeoUpgradeBlock({ path, includeIntro = true, includeFaq = true, openFaqCount }: SeoUpgradeBlockProps) {
  if (!Object.prototype.hasOwnProperty.call(seoUpgradeContent, path)) return null;

  const content = seoUpgradeContent[path];
  const links = content.links.filter((link) => safeInternalPath(link.href));

  return <section className={styles.root} aria-label={content.title}>
    {includeIntro ? <p className={styles.intro}>{content.intro}</p> : null}

    <div className={styles.sections}>
      {content.sections.map((section) => <section className={styles.section} id={sectionId(section.id)} key={section.id}>
        <h2>{section.title}</h2>
        {section.paragraphs.map((paragraph, index) => <p key={`${section.id}-p-${index}`}>{paragraph}</p>)}
        {section.list?.length ? <ul>
          {section.list.map((item, index) => <li key={`${section.id}-item-${index}`}>{item}</li>)}
        </ul> : null}
        {section.table ? <div className={`${styles.tableScroll} reference-table`} role="region" aria-label={`Таблица: ${section.title}`} tabIndex={0}>
          <table>
            <thead><tr>{section.table.headers.map((header, index) => <th scope="col" key={`${section.id}-head-${index}`}>{header}</th>)}</tr></thead>
            <tbody>{section.table.rows.map((row, rowIndex) => <tr key={`${section.id}-row-${rowIndex}`}>
              {row.map((cell, cellIndex) => <td key={`${section.id}-${rowIndex}-${cellIndex}`}><span className="reference-label" aria-hidden="true">{section.table?.headers[cellIndex]}</span>{cell}</td>)}
            </tr>)}</tbody>
          </table>
        </div> : null}
      </section>)}
    </div>

    {includeFaq && content.faq.length ? <FaqBlock openCount={openFaqCount} questions={content.faq} title="Частые вопросы" schema /> : null}

    {links.length ? <nav className={styles.related} aria-label="Связанные материалы">
      <h2>Продолжить выбор</h2>
      <ul>{links.map((link) => <li key={`${link.href}-${link.label}`}><a href={link.href}>{link.label}</a></li>)}</ul>
    </nav> : null}
  </section>;
}
