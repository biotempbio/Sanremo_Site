import type { ReactNode } from "react";
import "./SeoPackageCopy.css";
import { seoPackageApprovedCopy } from "./SeoPackageApprovedCopy";

type Props = { path: string; includeIntro?: boolean; includeFaq?: boolean; headingIds?: Record<string, string> };

const SAFE_LINK = /^\/(?!\/)[\w\-./#?=&%]*$/;

export function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${i++}`;
    if (match[1] !== undefined) {
      nodes.push(<strong key={key}>{match[1]}</strong>);
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const href = match[3].trim();
      if (SAFE_LINK.test(href)) {
        nodes.push(<a key={key} href={href}>{match[2]}</a>);
      } else {
        nodes.push(match[2]);
      }
    } else if (match[4] !== undefined) {
      nodes.push(<code key={key}>{match[4]}</code>);
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function approvedQuestions(path: string) {
  const nodes = seoPackageApprovedCopy[path]?.nodes ?? [];
  return nodes.flatMap((node, index) => {
    const answer = nodes[index + 1];
    return node.kind === "question" && answer?.kind === "paragraph"
      ? [{ question: node.text, answer: answer.text }]
      : [];
  });
}

export default function SeoPackageCopyBody({ path, includeIntro = true, includeFaq = true, headingIds }: Props) {
  const page = seoPackageApprovedCopy[path];
  if (!page) return null;
  const faqIndex = page.nodes.findIndex((node) => node.kind === "heading" && node.text === "Частые вопросы");
  const nodes = !includeFaq && faqIndex >= 0 ? page.nodes.slice(0, faqIndex) : page.nodes;
  return (
    <article className="prose">
      {includeIntro && page.intro ? <p>{renderInline(page.intro, "intro")}</p> : null}
      {nodes.map((node, index) => {
        const key = `node-${index}`;
        if (node.kind === "heading") {
          return <h2 key={key} id={headingIds?.[node.text]}>{renderInline(node.text, key)}</h2>;
        }
        if (node.kind === "question") {
          return <h3 key={key}>{renderInline(node.text, key)}</h3>;
        }
        if (node.kind === "paragraph") {
          return <p key={key}>{renderInline(node.text, key)}</p>;
        }
        if (node.kind === "list") {
          return (
            <ul key={key}>
              {node.items.map((item, itemIndex) => (
                <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
              ))}
            </ul>
          );
        }
        if (node.kind === "table") {
          return (
            <div key={key} className="seo-package-table reference-table" role="region" aria-label={node.headers[0]} tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {node.headers.map((header, headerIndex) => (
                      <th scope="col" key={`${key}-h-${headerIndex}`}>{renderInline(header, `${key}-h-${headerIndex}`)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {node.rows.map((row, rowIndex) => (
                    <tr key={`${key}-r-${rowIndex}`}>
                      {row.map((cell, cellIndex) => (
                        <td key={`${key}-r-${rowIndex}-c-${cellIndex}`}><span className="reference-label" aria-hidden="true">{node.headers[cellIndex]}</span>{renderInline(cell, `${key}-r-${rowIndex}-c-${cellIndex}`)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return null;
      })}
    </article>
  );
}
