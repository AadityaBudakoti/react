// Batch 8: server-render the new components with react-dom/server, from source, with no DOM.
// Fails on any thrown error or React warning. Run from tests/: node consumer/ssr_8.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { mkdirSync } from "node:fs";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out");
mkdirSync(out, { recursive: true });
const entry = `
import { createElement as h, Fragment } from "react";
import { renderToString } from "react-dom/server";
import * as L from "@aadi-ui/react";
import * as I from "@aadi-ui/icons";
import * as S from "@aadi-ui/shaders";
const f = () => {}, id = (x) => x.id, days = ["a", "b"];
const cases = {
  Icon: h(I.Icon, { name: "rupee", variant: "duotone", label: "Rupee" }), IconAll: h(Fragment, null, I.iconNames.map((name) => h(I.Icon, { key: name, name, variant: "filled" }))),
  ...Object.fromEntries(I.animatedIconNames.map((name) => ["Animated-" + name, h(I.AnimatedIcon, { name, on: true })])),
  Hold: h(L.HoldButton, { onConfirm: f }, "Delete"), Slide: h(L.SlideToConfirm, { label: "Slide", onConfirm: f }), Status: h(L.StatusButton, null, "Save"), Download: h(L.DownloadButton, { progress: NaN }), DownloadDone: h(L.DownloadButton, { done: true }),
  Group: h(L.ButtonGroup, { "aria-label": "g" }, h(L.Button, null, "a")), Split: h(L.SplitButton, { items: [] }, "Go"), Provider: h(L.ProviderButton, { provider: "X", lastUsed: true }), Fab: h(L.FloatingActions, { label: "New", defaultOpen: true, actions: [{ id: "1", label: "a", icon: null, onSelect: f }, { id: "2", label: "b", icon: null, onSelect: f }] }),
  Top: h(L.ScrollToTop), Theme: h(L.ThemeToggle, { value: "system", onValueChange: f }), ThemeSeg: h(L.ThemeToggle, { value: "dark", onValueChange: f, variant: "segmented" }), Voice: h(L.VoiceButton), Peel: h(L.PeelReveal, { label: "p", content: "x" }, "y"),
  Panels: h(L.ResizablePanels, null, h(L.ResizablePanel, { label: "a" }, "a"), h(L.ResizablePanel, { label: "b" }, "b")), Scroll: h(L.ScrollArea, { label: "s" }, "x"), Hover: h(L.HoverCard, { content: "x" }, h("a", { href: "#" }, "x")),
  Sort: h(L.SortableList, { "aria-label": "l", items: [{ id: "1" }], onItemsChange: f, getId: id, getLabel: id, renderItem: id }), Kanban: h(L.KanbanBoard, { "aria-label": "k", columns: [{ id: "a", title: "A" }, { id: "b", title: "B", limit: 0 }], value: { a: [{ id: "1" }] }, onValueChange: f, getId: id, getLabel: id, renderCard: id }),
  Heat: h(L.Heatmap, { title: "h", rows: days, columns: days, values: [[1, null], [NaN, 4]] }), HeatEmpty: h(L.Heatmap, { title: "h", rows: [], columns: [], values: [] }), CalHeat: h(L.CalendarHeatmap, { title: "c", values: {}, end: "2026-12-29", locale: "en-IN" }), Gauge: h(L.Gauge, { title: "g", value: null }), GaugeZones: h(L.Gauge, { title: "g", value: 900, zones: [{ to: 50, tone: "green", label: "ok" }] }),
  Radar: h(L.RadarChart, { title: "r", axes: ["a", "b", "c"], series: [{ name: "x", values: [1, null, 3] }] }), Scatter: h(L.ScatterChart, { title: "s", xLabel: "x", yLabel: "y", points: [{ id: "1", label: "a", x: 1, y: 1 }] }), ScatterEmpty: h(L.ScatterChart, { title: "s", xLabel: "x", yLabel: "y", points: [] }), Rings: h(L.ActivityRings, { title: "r", rings: [{ label: "a", value: 9, goal: 4 }, { label: "b", value: 1, goal: 0 }] }),
  Cal: h(L.EventCalendar, { events: [{ id: "1", title: "a", start: "2026-12-29T10:00" }, { id: "2", title: "bad", start: "nope" }], defaultDate: "2026-12-29", now: 1798500000000, locale: "en-IN" }), CalWeek: h(L.EventCalendar, { events: [], defaultView: "week" }), Gantt: h(L.Gantt, { "aria-label": "g", tasks: [{ id: "1", label: "a", start: "2026-12-01", end: "2026-12-05" }, { id: "2", label: "m", start: "2026-12-09", dependsOn: ["1", "gone"] }] }), GanttEmpty: h(L.Gantt, { "aria-label": "g", tasks: [] }),
  Tour: h(L.Tour, { open: true, onOpenChange: f, steps: [{ title: "a", content: "b" }] }), Onb: h(L.OnboardingChecklist, { tasks: [{ id: "1", title: "a", description: "x" }] }), Pricing: h(L.PricingTable, { locale: "en-IN", onSelect: f, plans: [{ id: "a", name: "A", monthly: null, features: [] }, { id: "b", name: "B", monthly: 10, yearly: 8, features: [{ text: "x", included: false }] }] }), Cookie: h(L.CookieBanner, { open: true, onDecide: f, categories: [] }, "x"),
  QR: h(L.QRCode, { value: "hello", label: "q", logo: "x" }), QRLong: h(L.QRCode, { value: "x".repeat(4000), label: "q" }), Sign: h(L.SignaturePad),
  Mesh: h(S.MeshGradient, { scrim: true }, "hi"), Silk: h(S.SilkBackground), Fog: h(S.FogLayer), Caustics: h(S.CausticsBackground), Meta: h(S.Metaballs), Thermal: h(S.ThermalBackground), Ripple: h(S.RippleImage, { src: "a.jpg", alt: "a" }), Trans: h(S.ImageTransition, { images: [{ src: "a.jpg", alt: "a" }], index: 5 }), Dither: h(S.DitherImage, { src: "a.jpg", alt: "a" }), Foil: h(S.HoloFoil, null, "x"), Lens: h(S.LiquidGlassLens, { src: "a.jpg", alt: "a" }),
};
let bad = 0, n = 0;
console.error = (...a) => { bad++; console.log("WARN", String(a[0]).slice(0, 200), a.slice(1, 3)); };
for (const [k, el] of Object.entries(cases)) { n++; try { renderToString(el); } catch (e) { bad++; console.log("FAIL", k, e.message); } }
console.log(n + " cases, " + bad + " problems");
process.exitCode = bad ? 1 : 0;
`;
const alias = Object.fromEntries(["core", "react", "icons", "shaders"].map((p) => [`@aadi-ui/${p}`, resolve(root, `packages/${p}/src/index.ts`)]));
await build({ stdin: { contents: entry, resolveDir: root, loader: "js" }, bundle: true, platform: "node", ...(process.env.REACT_DIR ? { alias: { react: `${process.env.REACT_DIR}/node_modules/react`, "react-dom": `${process.env.REACT_DIR}/node_modules/react-dom` } } : null), format: "cjs", outfile: resolve(out, "ssr_8.cjs"), loader: { ".css": "empty" }, jsx: "automatic", define: { "import.meta.env": "undefined" }, logLevel: "error", nodePaths: [resolve(root, "node_modules")], alias: { "@aadi-ui/core/styles.css": resolve(root, "packages/core/src/styles.css"), ...alias } });
await import(resolve(out, "ssr_8.cjs"));
