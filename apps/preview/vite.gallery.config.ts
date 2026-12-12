import { defineConfig, type PluginOption } from "vite";
import { fileURLToPath } from "node:url";
import base from "./vite.config";

/**
 * The gallery as a normal, code-split site: each demo file and its source load
 * on demand, so it stays fast as the kit grows. (vite.config.ts still builds the
 * single-file preview the e2e and accessibility suites open from disk.)
 * Run with `pnpm gallery` from the repo root.
 */
const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const notSingleFile = (p: PluginOption) => !(p && typeof p === "object" && "name" in p && String(p.name).includes("singlefile"));

export default defineConfig({
  ...base,
  base: "./",
  plugins: (base.plugins ?? []).filter(notSingleFile),
  // Stock photos (src/photos/*.webp) are real files here, each loaded lazily by its <img>.
  resolve: { ...base.resolve, alias: { ...(base.resolve?.alias as Record<string, string>), "@photos": r("./src/photos/index.ts") } },
  build: { outDir: "dist-gallery", emptyOutDir: true, chunkSizeWarningLimit: 2500, assetsInlineLimit: (file) => (file.endsWith(".webp") ? false : undefined) },
  preview: { port: 4321, open: true },
  server: { port: 4321, open: true },
});
