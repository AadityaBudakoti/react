import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { fileURLToPath } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// KaTeX's CSS lists each font three times (woff2, woff, ttf). Every browser we
// support reads woff2, so drop the others before they get inlined into the file.
const katexWoff2Only = {
  name: "katex-woff2-only",
  enforce: "pre" as const,
  transform(code: string, id: string) {
    if (!/katex(\.min)?\.css$/.test(id)) return null;
    return code.replace(/,\s*url\([^)]*\.woff\) format\("woff"\)/g, "").replace(/,\s*url\([^)]*\.ttf\) format\("truetype"\)/g, "");
  },
};

export default defineConfig({
  plugins: [katexWoff2Only, react(), viteSingleFile()],
  resolve: {
    alias: {
      "@aadi-ui/core/styles.css": r("../../packages/core/src/styles.css"),
      "@aadi-ui/core": r("../../packages/core/src/index.ts"),
      "@aadi-ui/three": r("../../packages/three/src/index.ts"),
      "@aadi-ui/react-three": r("../../packages/react-three/src/index.ts"),
      "@aadi-ui/react": r("../../packages/react/src/index.ts"),
      "@aadi-ui/editor": r("../../packages/editor/src/index.ts"),
      "@aadi-ui/social": r("../../packages/social/src/index.ts"),
      "@aadi-ui/commerce": r("../../packages/commerce/src/index.ts"),
      "@aadi-ui/dating": r("../../packages/dating/src/index.ts"),
      "@aadi-ui/media": r("../../packages/media/src/index.ts"),
      "@aadi-ui/icons": r("../../packages/icons/src/index.ts"),
      "@aadi-ui/shaders": r("../../packages/shaders/src/index.ts"),
      "@aadi-ui/ai": r("../../packages/ai/src/index.ts"),
      "@aadi-ui/health": r("../../packages/health/src/index.ts"),
      "@aadi-ui/landing": r("../../packages/landing/src/index.ts"),
      "@aadi-ui/civic": r("../../packages/civic/src/index.ts"),
      // Stock photos are gallery-only: here they resolve to "none", so the inlined
      // single file stays small and shows the generated art (see src/photos/index.ts).
      "@photos": r("./src/photos/off.ts"),
    },
    dedupe: ["react", "react-dom", "three"],
  },
  build: { outDir: "dist", assetsInlineLimit: 100000000 },
});
