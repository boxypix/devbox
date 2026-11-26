import type { MetricNode, PartKey } from "./parts";
import { PART_BY_KEY } from "./parts";

/** URL-safe slug; keeps parity with legacy hash codes (slashes → dashes). */
export function metricSlug(node: MetricNode): string {
  return String(node.code || node.id)
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function normalizeMetricSlug(slug: string): string {
  return String(slug || "")
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function walkTree(
  node: MetricNode,
  visit: (node: MetricNode, depth: number) => void,
  depth = 0
) {
  visit(node, depth);
  for (const child of node.children || []) walkTree(child, visit, depth + 1);
}

export function flattenTree(root: MetricNode): MetricNode[] {
  const list: MetricNode[] = [];
  walkTree(root, (n) => list.push(n));
  return list;
}

export function findNodeBySlug(root: MetricNode, slug: string): MetricNode | null {
  const needle = normalizeMetricSlug(slug);
  let found: MetricNode | null = null;
  walkTree(root, (n) => {
    if (found) return;
    if (n.id.toLowerCase() === needle || metricSlug(n) === needle) found = n;
  });
  return found;
}

export function getPathToNode(root: MetricNode, id: string): MetricNode[] {
  const path: MetricNode[] = [];
  function dfs(node: MetricNode): boolean {
    path.push(node);
    if (node.id === id) return true;
    for (const child of node.children || []) {
      if (dfs(child)) return true;
    }
    path.pop();
    return false;
  }
  dfs(root);
  return path;
}

export function allMetricRoutes() {
  const routes: { part: PartKey; slug: string; node: MetricNode }[] = [];
  for (const part of Object.values(PART_BY_KEY)) {
    for (const node of flattenTree(part.tree)) {
      if (node.id === part.tree.id || node.id === "root") continue;
      routes.push({ part: part.key, slug: metricSlug(node), node });
    }
  }
  return routes;
}

export function pageTitleForMetric(partName: string, node: MetricNode): string {
  const code = node.code || node.id;
  return `${node.name} (${code}) — ${partName} | Дерево метрик`;
}

export function pageDescriptionForMetric(node: MetricNode): string {
  const text = (node.short || node.why || node.name || "").replace(/\s+/g, " ").trim();
  if (text.length <= 160) return text;
  return text.slice(0, 157).trimEnd() + "…";
}
