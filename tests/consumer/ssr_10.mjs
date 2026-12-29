// Batch 10: server-render the 3D set from source. Fails on any error or React warning.
// Run from tests/: node consumer/ssr_10.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/ssr10.mjs");
await build({ stdin: { contents: `
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
// Straight from the new files: the package index also loads pieces built on @react-three/fiber 9, which needs React 19.
import { Globe3D } from "../../packages/react-three/src/globe/Globe3D";
import { PinMap3D } from "../../packages/react-three/src/pin-map/PinMap3D";
import { CoinFlip3D, Dice3D } from "../../packages/react-three/src/toss/Toss";
const R = { Globe3D, PinMap3D, CoinFlip3D, Dice3D };
import { ImageRing } from "@aadi-ui/react";
import { WARDS, COUNTS } from "./src/gallery/demos/civic-data";
const pl = [{ id: "a", name: "A", lng: 78, lat: 30 }, { id: "b", name: "B", lng: 13, lat: 52 }, { id: "x", name: "Nowhere", lng: 0, lat: 200 }], ar = WARDS.map((w) => ({ id: w.id, name: w.name.en, shape: w.shape })), im = (n) => Array.from({ length: n }, (_, i) => ({ id: "i" + i, src: "x.jpg", alt: "Picture " + i }));
const cases = {
  Globe: h(R.Globe3D, { label: "g", places: pl, arcs: [{ from: "a", to: "b" }, { from: "a", to: "zzz" }, { from: "a", to: "a" }], defaultValue: "b" }), GlobeEmpty: h(R.Globe3D, { label: "g", places: [] }), GlobeBadValue: h(R.Globe3D, { label: "g", places: pl, defaultValue: "gone" }),
  Map: h(R.PinMap3D, { label: "m", areas: ar, values: COUNTS, pins: [{ id: "p", name: "P", lng: 78.03, lat: 30.02 }, { id: "q", name: "Far", lng: 0, lat: 0 }], defaultValue: "w3" }), MapEmpty: h(R.PinMap3D, { label: "m", areas: [] }), MapPlain: h(R.PinMap3D, { label: "m", areas: ar.slice(0, 1) }),
  Dice: h(R.Dice3D), DiceOdd: h(R.Dice3D, { count: 99, defaultValue: [9, 0] }), DiceNone: h(R.Dice3D, { count: 0 }), Coin: h(R.CoinFlip3D), CoinOwn: h(R.CoinFlip3D, { heads: { label: "" }, tails: { label: "x", mark: "abcdef" }, defaultValue: "tails" }),
  Ring: h(ImageRing, { label: "r", images: im(9) }), Ring1: h(ImageRing, { label: "r", images: im(1) }), Ring0: h(ImageRing, { label: "r", images: [] }), Ring100: h(ImageRing, { label: "r", images: im(100), defaultValue: "i50" }),
};
const err = console.error; let bad = 0, n = 0;
for (const [k, el] of Object.entries(cases)) { n++; console.error = (...a) => { bad++; err("WARN", k, String(a[0]).slice(0, 160), a[1] ?? ""); }; try { const html = renderToString(el); if (/undefined|NaN|\\[object/.test(html.replace(/<[^>]*>/g, " ")) || /\\{[a-z]+\\}/.test(html.replace(/<style.*?<\\/style>/gs, ""))) { bad++; err("ODD TEXT", k); } } catch (e) { bad++; err("THROW", k, e.message); } }
console.log(n + " cases, " + bad + " problems"); process.exit(bad ? 1 : 0);
`, resolveDir: resolve(root, "apps/preview"), loader: "tsx" }, bundle: true, format: "esm", platform: "node", ...(process.env.REACT_DIR ? { alias: { react: `${process.env.REACT_DIR}/node_modules/react`, "react-dom": `${process.env.REACT_DIR}/node_modules/react-dom` } } : null), outfile: out, loader: { ".css": "empty" }, tsconfig: resolve(root, "tsconfig.json"), jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' }, logLevel: "error" });
await import(out);
