import { SITE } from "./parts";

/** Absolute site path with Astro base `/treem` */
export function withBase(path = "/"): string {
  const base = "/treem";
  if (!path || path === "/") return `${base}/`;
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${base}${clean.endsWith("/") ? clean : `${clean}/`}`;
}

export function asset(path: string): string {
  const clean = path.replace(/^\//, "");
  return `/treem/${clean}`;
}

export function canonical(path = "/"): string {
  if (path === "/" || path === "") return SITE.url;
  const clean = path.replace(/^\//, "").replace(/\/$/, "");
  return `${SITE.url}${clean}/`;
}
