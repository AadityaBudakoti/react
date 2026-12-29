// Batch 12: server-render the health pack, every demo and the odd cases from source. Fails on any error or React warning.
// Run from tests/: node consumer/ssr_12.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/ssr12.mjs");
await build({ stdin: { contents: `
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as C from "@aadi-ui/health";
import * as Demos from "./src/gallery/demos/health";
import { LibProvider, ToastProvider } from "@aadi-ui/react";
const p = { id: "a", name: "Asha" }, f = () => {}, now = Date.parse("2026-12-29T09:00:00+05:30"), hi = (x) => h(C.HealthProvider, { lang: "hi" }, x);
const each = Object.fromEntries(Object.entries(Demos).flatMap(([k, D]) => [[k, h(LibProvider, null, h(ToastProvider, null, h(D)))], [k + "Thumb", h(LibProvider, null, h(ToastProvider, null, h(D, { thumb: true })))]]));
const cases = {
  ...each,
  Family0: h(C.FamilySwitcher, { people: [], value: "x", onValueChange: f }), FamilyOdd: hi(h(C.FamilySwitcher, { people: [{ id: "1", name: "", born: "2099-01-01" }, { id: "2", name: "सुनीता बिष्ट", born: "bad", photo: "x" }], value: "zz", onValueChange: f })), ViewingSelf: h("div", null, h(C.ViewingBar, { person: { ...p, self: true }, onBack: f })), Banner: h(C.PatientBanner, { person: p }), BannerNone: hi(h(C.PatientBanner, { person: p, allergies: [], conditions: [], now })), Emergency: h(C.EmergencyCard, { person: p, contacts: [], covered: false, checked: "bad" }),
  Meds0: h(C.MedicineToday, { doses: [], onMark: f }), MedsOdd: hi(h(C.MedicineToday, { doses: [{ id: "1", medicine: { name: "X" }, amount: "1", at: "2026-12-29T00:10:00+05:30" }, { id: "2", medicine: { name: "X" }, amount: "1", at: "bad" }], readOnly: true, now, onMark: f })), Needed: h(C.AsNeeded, { medicine: { name: "X" }, amount: "1", taken: [], onTake: f }), Needed0: h(C.AsNeeded, { medicine: { name: "X" }, amount: "1", taken: ["bad"], maxPerDay: 0, now, onTake: f }), Rx0: h(C.Prescription, { items: [], patient: "A" }), RxOdd: hi(h(C.Prescription, { patient: "A", date: "2020-01-01", now, items: [{ id: "1", medicine: { name: "X" }, pattern: "", from: "bad", days: 0 }] })),
  ...Object.fromEntries(["bp", "glucose", "temp", "weight", "spo2", "pulse"].map((k) => ["Entry-" + k, hi(h(C.ReadingEntry, { kind: k, defaultUnit: "nope", onSave: f }))])), TrendFlat: h(C.ReadingTrend, { kind: "pulse", readings: [1, 2, 3].map((d) => ({ at: "2026-12-0" + d, value: 70 })) }), TrendSameTime: h(C.ReadingTrend, { kind: "bp", target: { high2: 80 }, readings: [{ at: now, value: 120 }, { at: now, value: 121, value2: 80 }, { at: "bad", value: 1 }, { at: now, value: NaN }] }),
  Lab0: h(C.LabReport, { title: "t", patient: "A", results: [] }), LabOdd: hi(h(C.LabReport, { title: "t", patient: "A", collected: "bad", results: [{ id: "1", name: "x", value: 5, low: 5, high: 5 }, { id: "2", name: "y", value: 0, low: 10, high: 1 }, { id: "3", name: "z", value: 1, unit: "g", previous: { value: 2, unit: "mg", at: now } }] })), Records0: h(C.RecordTimeline, { records: [], onOpen: f }), RecordsOdd: h(C.RecordTimeline, { records: [{ id: "1", kind: "document", title: "t", date: "bad" }], onOpen: f }), Vax0: h(C.VaccineList, { vaccines: [], patient: "A" }), VaxOdd: h(C.VaccineList, { vaccines: [{ id: "1", name: "x", due: "bad" }], patient: "A", now }),
  Share0: h(C.ShareRecords, { to: { name: "A" }, purpose: "p", kinds: [], lengths: [], onShare: f, onRefuse: f }), Access0: h(C.AccessList, { grants: [], onStop: f }), AccessOdd: hi(h(C.AccessList, { grants: [{ id: "1", name: "A", what: "x", until: "bad" }], onStop: f, now })), Abha: hi(h(C.AbhaField, { value: "123456789012345678", error: "e" })),
};
const err = console.error; let bad = 0, n = 0;
for (const [k, el] of Object.entries(cases)) { n++; console.error = (...a) => { bad++; err("WARN", k, String(a[0]).slice(0, 160), a[1] ?? ""); }; try { const html = renderToString(el); if (/opacity:0[;"]|visibility:hidden/.test(html)) { bad++; err("HIDDEN BEFORE JAVASCRIPT", k); } if (html.includes("<script>")) { bad++; err("UNSAFE", k); } if (/undefined|NaN|\\[object/.test(html.replace(/<[^>]*>/g, " ")) || /\\{[a-z]+\\}/.test(html.replace(/<style.*?<\\/style>/gs, ""))) { bad++; err("ODD TEXT", k); } } catch (e) { bad++; err("THROW", k, e.message); } }
console.log(n + " cases, " + bad + " problems"); process.exit(bad ? 1 : 0);
`, resolveDir: resolve(root, "apps/preview"), loader: "tsx" }, bundle: true, format: "esm", platform: "node", ...(process.env.REACT_DIR ? { alias: { react: `${process.env.REACT_DIR}/node_modules/react`, "react-dom": `${process.env.REACT_DIR}/node_modules/react-dom` } } : null), outfile: out, loader: { ".css": "empty" }, tsconfig: resolve(root, "tsconfig.json"), jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' }, logLevel: "error", plugins: [{ name: "no-photos", setup: (b) => b.onResolve({ filter: /^@photos$/ }, () => ({ path: resolve(root, "apps/preview/src/photos/off.ts") })) }] });
await import(out);
