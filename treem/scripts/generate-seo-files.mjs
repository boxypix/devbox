import { writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { pathToFileURL as toURL } from "node:url";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");
mkdirSync(publicDir, { recursive: true });

const SITE = "https://sidorkin.dev/treem/";
const PARTS = ["b2c", "b2b", "qa", "support", "a11y", "ai", "perf", "priv", "games"];
const SANDBOX = ["formulas", "funnel", "quiz"];

function loadTree(filePath) {
  const text = readFileSync(filePath, "utf8");
  const match = text.match(/export const (T_\w+)\s*=\s*/);
  if (!match) throw new Error(`No export in ${filePath}`);
  const name = match[1];
  let body = text.slice(match.index + match[0].length);
  body = body.split(/\nexport default|\nif \(typeof window/)[0];
  const sandbox = { console };
  vm.runInNewContext(`${name} = ${body}; this.result = ${name};`, sandbox);
  return sandbox.result;
}

function walk(node, out = []) {
  out.push(node);
  for (const child of node.children || []) walk(child, out);
  return out;
}

function slug(node) {
  return String(node.code || node.id || "")
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const urls = [SITE, `${SITE}sandbox/`];
for (const part of PARTS) {
  urls.push(`${SITE}${part}/`);
  const tree = loadTree(join(root, "src/data", `t_${part}.js`));
  for (const node of walk(tree)) {
    if (node.id === tree.id || node.id === "root") continue;
    urls.push(`${SITE}${part}/${slug(node)}/`);
  }
}
for (const s of SANDBOX) urls.push(`${SITE}sandbox/${s}/`);

const uniq = [...new Set(urls)];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniq
  .map(
    (u) => `  <url>
    <loc>${u}</loc>
  </url>`
  )
  .join("\n")}
</urlset>
`;

const robots = `User-agent: *
Allow: /

Sitemap: https://sidorkin.dev/treem/sitemap.xml
`;

writeFileSync(join(publicDir, "sitemap.xml"), sitemap, "utf8");
writeFileSync(join(publicDir, "robots.txt"), robots, "utf8");

// GSC property is the domain root (sidorkin.dev), so the sitemap Google fetches
// must live at https://sidorkin.dev/sitemap.xml — not only under /treem/.
const siteRoot = join(root, "..");
writeFileSync(join(siteRoot, "sitemap.xml"), sitemap, "utf8");
writeFileSync(
  join(siteRoot, "robots.txt"),
  `User-agent: *
Allow: /

Sitemap: https://sidorkin.dev/sitemap.xml
`,
  "utf8"
);
writeFileSync(
  join(siteRoot, "_headers"),
  `/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  X-Content-Type-Options: nosniff

/robots.txt
  Content-Type: text/plain; charset=utf-8
`,
  "utf8"
);
console.log(`SEO: ${uniq.length} urls → public/sitemap.xml and /sitemap.xml (domain root)`);
