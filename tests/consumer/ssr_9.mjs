// Batch 9: server-render the civic pack, both languages, from source. Fails on any error or React warning.
// Run from tests/: node consumer/ssr_9.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/ssr9.mjs");
await build({ stdin: { contents: `
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as C from "@aadi-ui/civic";
import { WARDS, COUNTS, COMPLAINTS, SIMILAR, NOW } from "./src/gallery/demos/civic-data";
const f = () => {}, p = async () => ({ id: "x" });
const cat = [{ id: "a", name: "A" }, { id: "b", name: { en: "B", hi: "ब" }, urgent: true, sensitive: true }];
const cases = {
  Switch: h(C.LanguageSwitch, { value: "en", onValueChange: f }), SwitchMany: h(C.LanguageSwitch, { value: "a", onValueChange: f, languages: ["a","b","c","d"].map((x) => ({ code: x, name: x })) }),
  ...Object.fromEntries(["what","where","details","you","check"].map((s) => ["Form-" + s, h(C.ComplaintForm, { categories: cat, wards: WARDS, onSubmit: p, defaultStep: s, emergencyNumber: "112", defaultDraft: { category: "b" } })])), FormBare: h(C.ComplaintForm, { categories: [], onSubmit: p }),
  Photos: h(C.EvidencePhotos), Place: h(C.LocationField), PlaceMap: h(C.LocationField, { wards: WARDS, defaultValue: { address: "", landmark: "", lng: 0, lat: 0, accuracy: 900 } }), Similar: h(C.SimilarReports, { reports: SIMILAR, onSupport: f }), SimilarNone: h(C.SimilarReports, { reports: [], onSupport: f }),
  Receipt: h(C.ComplaintReceipt, { id: "x", dueBy: "bad", trackUrl: "https://a.b", anonymous: true }), ...Object.fromEntries(COMPLAINTS.map((c) => ["Track-" + c.status, h(C.ComplaintTracker, { complaint: c, now: NOW })])), TrackBare: h(C.ComplaintTracker, { complaint: { id: "1", title: "t", status: "merged", mergedInto: "2", events: [{ id: "1", kind: "nonsense" }] } }), TrackOdd: h(C.ComplaintTracker, { complaint: { id: "1", title: "t", status: "nonsense", dueBy: "x" } }),
  Review: h(C.ResolutionReview, { onAnswer: f, reopenUntil: "2026-01-01" }), ReviewOver: h(C.ResolutionReview, { onAnswer: f, onAppeal: f, now: NOW, reopenUntil: "2026-01-01", before: { src: "a", alt: "a" } }), Card: h(C.ComplaintCard, { complaint: COMPLAINTS[0], href: "#" }),
  Map: h(C.WardMap, { wards: WARDS, title: "m", values: COUNTS }), MapEmpty: h(C.WardMap, { wards: [], title: "m" }), MapNoData: h(C.WardMap, { wards: WARDS, title: "m", values: {} }), MapFlat: h(C.WardMap, { wards: WARDS, title: "m", values: Object.fromEntries(WARDS.map((w) => [w.id, 0])), defaultView: "list" }), MapPoint: h(C.WardMap, { wards: [{ id: "a", name: "a", shape: { type: "Polygon", coordinates: [[[1, 1], [1, 1]]] } }], title: "m" }),
  Officer: h(C.OfficerCard, { name: "Asha", post: "p", hours: { days: [1, 3], from: "10:00", to: "17:00" } }), OfficerNow: h(C.OfficerCard, { name: { en: "Asha Negi", hi: "आशा नेगी" }, post: "p", now: NOW, closedToday: true, hours: { days: [1, 2, 3, 6, 0], from: "20:00", to: "02:00" }, state: "leave", leaveUntil: "2027-01-01", cover: { name: "x" } }), OfficerEmpty: h(C.OfficerCard, { post: "p" }),
  Notice: h(C.PublicNotice, { title: "n" }, "x ".repeat(400)), NoticeAll: h(C.PublicNotice, { title: "n", now: NOW, from: "2026-12-01", to: "2026-12-29", urgent: true, areas: ["a"], files: [{ label: "f", href: "#", bytes: 1 }], verifyUrl: "https://a.b", textLang: { code: "hi", name: "हिन्दी" } }), NoticeGone: h(C.PublicNotice, { title: "n", withdrawn: true, replacedBy: { href: "#" } }),
  Service: h(C.ServiceGuide, { name: "s" }), ServiceFree: h(C.ServiceGuide, { name: "s", fee: 0, days: 1, documents: [{ id: "a", name: "a", when: "x" }] }), Lines: h(C.HelplineList, { lines: [{ number: "112", name: "a", emergency: true }] }), LinesNone: h(C.HelplineList, { lines: [] }), Emergency: h(C.EmergencyNote, { number: "112" }), Due: h(C.Deadline, {}),
};
const err = console.error; let bad = 0, n = 0;
for (const lang of ["en", "hi"]) for (const [k, el] of Object.entries(cases)) { n++; console.error = (...a) => { bad++; err("WARN", lang, k, String(a[0]).slice(0, 160), a[1] ?? ""); }; try { const html = renderToString(h(C.CivicProvider, { lang }, el)); if (/undefined|NaN|\\[object/.test(html.replace(/<[^>]*>/g, " ")) || /\\{[a-z]+\\}/.test(html.replace(/<style.*?<\\/style>/gs, ""))) { bad++; err("ODD TEXT", lang, k); } } catch (e) { bad++; err("THROW", lang, k, e.message); } }
console.log(n + " cases, " + bad + " problems"); process.exit(bad ? 1 : 0);
`, resolveDir: resolve(root, "apps/preview"), loader: "tsx" }, bundle: true, format: "esm", platform: "node", ...(process.env.REACT_DIR ? { alias: { react: `${process.env.REACT_DIR}/node_modules/react`, "react-dom": `${process.env.REACT_DIR}/node_modules/react-dom` } } : null), outfile: out, loader: { ".css": "empty" }, tsconfig: resolve(root, "tsconfig.json"), jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' }, logLevel: "error" });
await import(out);
