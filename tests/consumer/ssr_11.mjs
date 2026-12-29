// Batch 11: server-render the landing pack and both sample pages from source. Fails on any error or React warning.
// Run from tests/: node consumer/ssr_11.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/ssr11.mjs");
await build({ stdin: { contents: `
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as C from "@aadi-ui/landing";
import { ProductPageDemo, HomestayPageDemo } from "./src/gallery/demos/landing";
import { LibProvider } from "@aadi-ui/react";
const img = { src: "x.jpg", alt: "A hill" }, f = async () => {}, q = (n) => Array.from({ length: n }, (_, i) => ({ id: "q" + i, quote: "word ".repeat(i * 60 + 3), name: i % 2 ? "Asha" : "सुनीता बिष्ट" }));
const cases = {
  ProductPage: h(LibProvider, null, h(ProductPageDemo)), HomestayPage: h(LibProvider, null, h(HomestayPageDemo)),
  Hero: h(C.Hero, { title: "T" }), HeroCover: h(C.Hero, { title: "T".repeat(90), layout: "cover", image: img }), HeroCoverNoImage: h(C.Hero, { title: "T", layout: "cover" }), Head: h(C.SectionHeading, { title: "T" }), Cta: h(C.CallToAction, { title: "T", image: img, actions: [{ label: "a" }, { label: "b", href: "#", newTab: true }, { label: "c" }] }), Header: h(C.LandingHeader, { brand: "B" }), HeaderFull: h(C.LandingHeader, { brand: "B", over: true, links: [{ label: "a", href: "#", current: true }], action: { label: "x" } }), Sticky: h(C.StickyCta, { action: { label: "x" }, after: { current: null } }),
  Logos0: h(C.LogoStrip, { title: "t", logos: [] }), Logos: h(C.LogoStrip, { title: "t", moving: true, logos: "abcdef".split("").map((name) => ({ name, href: "#" })) }), Rows: h(C.FeatureRows, { rows: [{ title: "a", text: "b" }, { title: "c", text: "d", image: { src: "", alt: "none" } }] }), Tabs0: h(C.FeatureTabs, { label: "l", tabs: [] }), Tabs: h(C.FeatureTabs, { label: "l", defaultValue: "zz", tabs: [{ id: "a", title: "a", text: "b" }] }), How: h(C.HowItWorks, { steps: [{ title: "a", text: "b", image: img }] }), BA: h(C.BeforeAfter, { label: "l", before: img, after: img, defaultPosition: 400 }), Video: h(C.VideoEmbed, { title: "v", poster: img, youtube: "aqz-KE-bpKQ" }), VideoBad: h(C.VideoEmbed, { title: "v", poster: img, youtube: '"><script>' }),
  Stats: h(C.StatBand, { stats: [{ value: "1", label: "a" }] }), Q0: h(C.Testimonials, { items: [] }), Q1: h(C.Testimonials, { items: q(1), layout: "row" }), Q5: h(C.Testimonials, { items: q(5) }), QRow: h(C.Testimonials, { items: q(5), layout: "row" }), Team: h(C.TeamGrid, { people: [{ name: "", role: "r" }, { name: "Asha", role: "r", href: "#" }] }),
  Compare: h(C.PlanCompare, { label: "l", plans: [{ id: "a", name: "A" }], groups: [{ name: "g", rows: [{ label: "r", values: {} }] }] }), Price: h(C.PriceEstimator, { label: "l", tiers: [{ upTo: 5, each: 2.5 }], unit: { one: "a", many: "b" }, defaultValue: 3 }), PriceBeyond: h(C.PriceEstimator, { label: "l", tiers: [], unit: { one: "a", many: "b" } }), Sign: h(C.SignupForm, { onSubmit: f, consent: "ok", showLabel: true }), Count: h(C.Countdown, { to: "2027-01-01T00:00:00Z", label: "l" }), CountOver: h(C.Countdown, { to: 5, now: 10, label: "l" }), CountBad: h(C.Countdown, { to: "soon", label: "l" }), Footer: h(C.SiteFooter, { brand: "B" }),
};
const err = console.error; let bad = 0, n = 0;
for (const [k, el] of Object.entries(cases)) { n++; console.error = (...a) => { bad++; err("WARN", k, String(a[0]).slice(0, 160), a[1] ?? ""); }; try { const html = renderToString(el); if (/opacity:0[;"]|visibility:hidden/.test(html)) { bad++; err("HIDDEN BEFORE JAVASCRIPT", k); } if (html.includes("<script>")) { bad++; err("UNSAFE", k); } if (/undefined|NaN|\\[object/.test(html.replace(/<[^>]*>/g, " ")) || /\\{[a-z]+\\}/.test(html.replace(/<style.*?<\\/style>/gs, ""))) { bad++; err("ODD TEXT", k); } } catch (e) { bad++; err("THROW", k, e.message); } }
console.log(n + " cases, " + bad + " problems"); process.exit(bad ? 1 : 0);
`, resolveDir: resolve(root, "apps/preview"), loader: "tsx" }, bundle: true, format: "esm", platform: "node", ...(process.env.REACT_DIR ? { alias: { react: `${process.env.REACT_DIR}/node_modules/react`, "react-dom": `${process.env.REACT_DIR}/node_modules/react-dom` } } : null), outfile: out, loader: { ".css": "empty" }, tsconfig: resolve(root, "tsconfig.json"), jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' }, logLevel: "error", plugins: [{ name: "no-photos", setup: (b) => b.onResolve({ filter: /^@photos$/ }, () => ({ path: resolve(root, "apps/preview/src/photos/off.ts") })) }] });
await import(out);
