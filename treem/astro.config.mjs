import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://sidorkin.dev",
  base: "/treem",
  trailingSlash: "always",
  build: {
    format: "directory",
  },
  vite: {
    build: {
      assetsInlineLimit: 0,
    },
  },
});
