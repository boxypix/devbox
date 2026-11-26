import type { APIRoute } from "astro";
import { PARTS, SANDBOX_PAGES, SITE } from "../lib/parts";
import { allMetricRoutes } from "../lib/tree";

export const GET: APIRoute = () => {
  const urls: string[] = [SITE.url, `${SITE.url}sandbox/`];
  for (const p of PARTS) urls.push(`${SITE.url}${p.key}/`);
  for (const r of allMetricRoutes()) urls.push(`${SITE.url}${r.part}/${r.slug}/`);
  for (const s of SANDBOX_PAGES) urls.push(`${SITE.url}sandbox/${s.slug}/`);

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u}</loc>
  </url>`
  )
  .join("\n")}
</urlset>
`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
