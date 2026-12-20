import styles from "./NodeLinks.module.css";

export type NodeLink = { slug: string; name: string; count: number };

export function NodeLinks({ nodes, model, label }: { nodes: NodeLink[]; model?: string; label: string }) {
  if (!nodes.length) return null;
  return <nav className={styles.nodes} aria-label={label} data-part-nodes="">
    <h3>{label}</h3>
    <ul>{nodes.map(node => <li key={node.slug}>
      <a href={`/parts/${node.slug}/${model ? "?model=" + encodeURIComponent(model) : ""}`}>
        {node.name}<span aria-label={`Позиций: ${node.count}`}>{node.count}</span>
      </a>
    </li>)}</ul>
  </nav>;
}
