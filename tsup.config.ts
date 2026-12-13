import { defineConfig } from "tsup";
import { fileURLToPath } from "node:url";

const coreCss = fileURLToPath(new URL("./packages/core/src/styles.css", import.meta.url));

/**
 * One config for every package. Each build:
 *  - ESM + type declarations
 *  - CSS extracted to dist/styles.css (import it once at your app root)
 *  - "use client" banner on React packages so Next.js App Router treats them as client components
 *  - peer/workspace dependencies left external
 */
export default defineConfig((opts) => ({
  entry: { index: "src/index.ts" },
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  // No rollup tree-shaking pass: it strips the "use client" directive. ESM output is
  // still tree-shakable by the app's bundler (sideEffects: ["*.css"]).
  treeshake: false,
  target: "es2020",
  external: [/^react/, /^react-dom/, /^three/, /^@react-three\//, /^motion/, /^radix-ui/, /^@radix-ui\//, /^@aadi-ui\/(?!core\/styles\.css)/, /^@floating-ui\//],
  noExternal: [/^@aadi-ui\/core\/styles\.css$/],
  banner: opts.env?.CLIENT ? { js: '"use client";' } : undefined,
  loader: { ".css": "css" },
  // Bundle the shared tokens/glass CSS into each React package's styles.css, so apps
  // import exactly one stylesheet per package and never a JS-side CSS import.
  esbuildPlugins: [
    {
      name: "inline-core-css",
      setup(build) {
        build.onResolve({ filter: /^@aadi-ui\/core\/styles\.css$/ }, () => ({ path: coreCss }));
      },
    },
  ],
}));
