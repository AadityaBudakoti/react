import { defineConfig, type PluginOption } from "vite";
import base from "./vite.config";

/**
 * The gallery as a normal, code-split site: each demo file and its source load
 * on demand, so it stays fast as the kit grows. (vite.config.ts still builds the
 * single-file preview the e2e and accessibility suites open from disk.)
 * Run with `pnpm gallery` from the repo root.
 */
const notSingleFile = (p: PluginOption) => !(p && typeof p === "object" && "name" in p && String(p.name).includes("singlefile"));

export default defineConfig({
  ...base,
  base: "./",
  plugins: (base.plugins ?? []).filter(notSingleFile),
  build: { outDir: "dist-gallery", emptyOutDir: true, chunkSizeWarningLimit: 2500 },
  preview: { port: 4321, open: true },
  server: { port: 4321, open: true },
});
