// Batch 2.0.2: server-render the Treemap (open, picked, empty, bad path, depth 1) with react-dom/server,
// from source, with no DOM. Fails on any thrown error or React warning.
// Run from tests/: node consumer/ssr_202.mjs   (bundles the source, React included, with esbuild first)
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const out = resolve(here, "../.out");
mkdirSync(out, { recursive: true });

const entry = `
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as L from "@aadi-ui/react";
const disk = { label: "C:", children: [
  { label: "Users", children: [{ label: "you", children: [{ label: "a.mp4", value: 5e9, category: "v" }, { label: "b.txt", value: 2e3, category: "d" }] }] },
  { label: "pagefile.sys", value: 8e9, tone: "indigo" },
  { label: "zero", value: 0 }, { label: "bad", value: -4 }, { label: "nan", value: NaN },
  ...Array.from({ length: 40 }, (_, i) => ({ label: "tiny" + i, value: 1e3 })),
] };
const cats = [{ id: "v", label: "Videos", tone: "purple" }, { id: "d", label: "Docs", tone: "teal" }];
export const cases = {
  Treemap: h(L.Treemap, { title: "Disk", data: disk, categories: cats }),
  TreemapOpen: h(L.Treemap, { title: "Disk", data: disk, categories: cats, defaultPath: ["Users", "you"], defaultSelected: ["Users", "you", "a.mp4"], renderDetail: () => h("button", null, "Show") }),
  TreemapDepth1: h(L.Treemap, { title: "Disk", data: disk, depth: 1, legend: false, locale: "de-DE" }),
  TreemapBadPath: h(L.Treemap, { title: "Disk", data: disk, path: ["nope", "x"] }),
  TreemapEmpty: h(L.Treemap, { title: "Empty", data: { label: "Empty", children: [] } }),
  TreemapLeafRoot: h(L.Treemap, { title: "One", data: { label: "file", value: 10 } }),
};
export { renderToString };
`;
const entryFile = resolve(out, "ssr_202_entry.jsx");
writeFileSync(entryFile, entry);
const bundle = resolve(out, "ssr_202.cjs");
await build({
  entryPoints: [entryFile],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: bundle,
  jsx: "automatic",
  loader: { ".css": "empty" },
  tsconfig: resolve(root, "tsconfig.json"),
  nodePaths: [resolve(root, "node_modules"), resolve(root, "packages/react/node_modules")],
  define: { "import.meta.env": "{}" },
  absWorkingDir: root,
  logLevel: "warning",
});

const warnings = [];
const origError = console.error, origWarn = console.warn;
console.error = (...a) => warnings.push(a.join(" "));
console.warn = (...a) => warnings.push(a.join(" "));
const { cases, renderToString } = createRequire(import.meta.url)(bundle);
let fail = 0;
for (const [name, el] of Object.entries(cases)) {
  const before = warnings.length;
  try {
    const html = renderToString(el);
    if (warnings.length > before) throw new Error(warnings.slice(before).join(" | "));
    process.stdout.write(`PASS ${name.padEnd(24)} ${html.length} bytes\n`);
  } catch (e) {
    fail++;
    process.stdout.write(`FAIL ${name} ${String(e).slice(0, 300)}\n`);
  }
}
console.error = origError;
console.warn = origWarn;
console.log(fail ? `${fail} failed` : `all ${Object.keys(cases).length} server-rendered`);
process.exit(fail ? 1 : 0);
