// Batch 2.4: server-render every new motion/effects component with react-dom/server,
// from source, with no DOM. Fails on any thrown error or React warning.
// Run from tests/: node consumer/ssr_24.mjs   (bundles the source, React included, with esbuild first)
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
const noop = () => {};
const items = [{ id: "a", title: "A", body: "x", media: h("div") }, { id: "b", title: "B", body: "y", media: h("div") }];
export const cases = {
  TextReveal: h(L.TextReveal, { as: "h2" }, "Calm motion, नमस्ते 👋🏽"),
  TextRevealLetters: h(L.TextReveal, { by: "letter" }, "Letters"),
  Typewriter: h(L.Typewriter, { words: ["one", "two"] }),
  RotatingText: h(L.RotatingText, { words: ["calm", "quick"], announce: true }),
  ShimmerText: h(L.ShimmerText, null, "Loading…"),
  GradientText: h(L.GradientText, { shimmer: true, as: "h1" }, "Hello"),
  NumberTicker: h(L.NumberTicker, { value: 1234.5, format: { style: "currency", currency: "INR" } }),
  NumberTickerEmpty: h(L.NumberTicker, { value: null }),
  AuroraBackground: h(L.AuroraBackground, { intensity: "strong" }),
  GridPattern: h(L.GridPattern, { highlights: 4 }),
  DotPattern: h(L.DotPattern, null),
  Spotlight: h(L.Spotlight, null),
  BeamsBackground: h(L.BeamsBackground, { orientation: "horizontal" }),
  Meteors: h(L.Meteors, null),
  NoiseOverlay: h(L.NoiseOverlay, { animated: true }),
  SpotlightCard: h(L.SpotlightCard, { as: "article", glass: true }, "card"),
  BorderBeam: h("div", { style: { position: "relative" } }, h(L.BorderBeam, { variant: "glow" })),
  BentoGrid: h(L.BentoGrid, null, h(L.BentoCard, { title: "T", detail: "d", href: "#x", colSpan: 2 })),
  ExpandableCard: h(L.ExpandableCard, { title: "Trip", media: h("div") }, "detail"),
  ExpandableCardOpen: h(L.ExpandableCard, { title: "Trip", defaultOpen: true }, "detail"),
  Marquee: h(L.Marquee, { "aria-label": "Logos" }, h("li", null, "A"), h("li", null, "B")),
  FloatingDock: h(L.FloatingDock, { items: [{ id: "h", label: "Home", icon: h("svg"), active: true }, { id: "s", label: "Search", icon: h("svg"), href: "#s" }] }),
  FloatingDockCollapsed: h(L.FloatingDock, { collapse: "always", items: [{ id: "h", label: "Home", icon: h("svg") }] }),
  AnimatedList: h(L.AnimatedList, { items: [1, 2], getKey: String, renderItem: (x) => String(x), announce: (x) => String(x) }),
  ScrollProgress: h(L.ScrollProgress, null),
  ScrollScale: h(L.ScrollScale, null, "x"),
  Parallax: h(L.Parallax, { as: "section" }, "x"),
  StickyScrollReveal: h(L.StickyScrollReveal, { items }),
  Timeline: h(L.Timeline, { items: [{ id: "a", date: "Jan", dateTime: "2026-01", title: "T", body: "b" }] }),
  PressEffect: h(L.PressEffect, null, h("button", { type: "button" }, "Press")),
};
export { renderToString };
`;
const entryFile = resolve(out, "ssr_24_entry.jsx");
writeFileSync(entryFile, entry);
const bundle = resolve(out, "ssr_24.cjs");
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
