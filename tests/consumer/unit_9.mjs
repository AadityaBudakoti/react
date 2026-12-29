// Batch 9: the civic pack's rules, with no browser. Run from tests/: node consumer/unit_9.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/unit9.mjs");
await build({ stdin: { contents: `export * from "${root}/packages/civic/src/utils.ts"; export { rankSteps } from "${root}/packages/civic/src/WardMap.tsx"; export { officeState } from "${root}/packages/civic/src/Info.tsx"; export { sortEvents } from "${root}/packages/civic/src/Tracker.tsx"; export { en, hi } from "${root}/packages/civic/src/strings.ts"; export * as lang from "${root}/packages/civic/src/lang.tsx"; export { renderToString } from "react-dom/server"; export { createElement } from "react";`, resolveDir: resolve(root, "apps/preview"), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: out, loader: { ".css": "empty" }, tsconfig: resolve(root, "tsconfig.json"), jsx: "automatic", banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' }, logLevel: "error" });
const m = await import(out);
let ok = 0, bad = 0;
const eq = (name, a, b) => { const y = JSON.stringify(a) === JSON.stringify(b); y ? ok++ : bad++; if (!y) console.log("FAIL", name, "got", JSON.stringify(a), "wanted", JSON.stringify(b)); };

for (const [i, o] of [["9876543210", "9876543210"], ["+91 98765 43210", "9876543210"], ["098765-43210", "9876543210"], ["0091 9876543210", "9876543210"], ["९८७६५४३२१०", "9876543210"], ["৯৮৭৬৫৪৩২১০", "9876543210"], ["9198765432", "9198765432"], ["5876543210", null], ["98765", null], ["", null], ["98765432101", null]]) eq(`mobile ${i}`, m.indianMobile(i), o);
eq("landline", m.telHref("0100 255-0105"), "tel:01002550105"); eq("intl", m.telHref("+91-135 265"), "tel:+91135265");

// A made-up number that passes the check: try the ten last digits of 23412341234_ and expect exactly one.
const valid = [...Array(10).keys()].map((d) => `23412341234${d}`).filter((n) => m.findAadhaar(n).length);
eq("aadhaar: one check digit fits", valid.length, 1);
const v = valid[0], sp = `${v.slice(0, 4)} ${v.slice(4, 8)} ${v.slice(8)}`;
eq("aadhaar in text, spaced", m.findAadhaar(`My number is ${sp}, please help`), [sp]);
eq("aadhaar in Hindi digits", m.findAadhaar([...v].map((c) => String.fromCodePoint(0x966 + +c)).join("")).length, 1);
eq("aadhaar: part of a longer number is ignored", m.findAadhaar(`9${v}`).length, 0);
eq("aadhaar: starting with 1 is ignored", m.findAadhaar("112345678901").length, 0);

const T = Date.parse;
const h = { days: [1, 2, 3, 4, 5], from: "10:00", to: "17:00" }, z = "Asia/Kolkata";
eq("open Tuesday 11:20 IST", m.officeState(h, T("2026-12-29T11:20:00+05:30"), z), { open: true, day: 2, inDays: 0 });
eq("closed at 17:00 sharp, opens tomorrow", m.officeState(h, T("2026-12-29T17:00:00+05:30"), z), { open: false, day: 2, inDays: 1 });
eq("early morning, opens today", m.officeState(h, T("2026-12-29T07:00:00+05:30"), z), { open: false, day: 2, inDays: 0 });
eq("Friday evening, opens Monday", m.officeState(h, T("2027-01-01T18:00:00+05:30"), z), { open: false, day: 5, inDays: 3 });
eq("open once a week, just closed", m.officeState({ ...h, days: [2] }, T("2026-12-29T18:00:00+05:30"), z), { open: false, day: 2, inDays: 7 });
const night = { days: [6], from: "22:00", to: "06:00" };
eq("night shift runs into Sunday", m.officeState(night, T("2027-01-03T03:00:00+05:30"), z).open, true);
eq("night shift, Saturday 3 am is closed", m.officeState(night, T("2027-01-02T03:00:00+05:30"), z).open, false);

eq("steps: few values", m.rankSteps([3, 3, null, 5]), [[3, 3], [5, 5]]);
eq("steps: none", m.rankSteps([null, undefined, NaN]), []);
const st = m.rankSteps([0, 1, 2, 3, 4, 5, 6, 7, 8, 900]); eq("steps: outlier stays in the top step", [st.length, st[4]], [5, [8, 900]]);
eq("steps cover every value once", [1, 1, 1, 1, 1, 1, 2, 3, 4, 5, 6, 7].every((x) => m.rankSteps([1, 1, 1, 1, 1, 1, 2, 3, 4, 5, 6, 7]).filter(([a, b]) => x >= a && x <= b).length === 1), true);

const holed = { type: "Polygon", coordinates: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]], [[1, 1], [3, 1], [3, 3], [1, 3], [1, 1]]] };
eq("point in ward with a hole", [m.inShape(holed, 0.5, 0.5), m.inShape(holed, 2, 2), m.inShape(holed, 9, 9)], [true, false, false]);

eq("events: out of order and undated", m.sortEvents([{ id: "a", kind: "note", at: "2026-12-01" }, { id: "b", kind: "note", at: "nope" }, { id: "d", kind: "note", at: "2026-12-09" }, { id: "c", kind: "note", at: "2026-12-05" }]).map((e) => e.id), ["d", "c", "b", "a"]);

eq("Hindi has every label", Object.keys(m.en).filter((k) => !m.hi[k]), []);
eq("Hindi keeps every {value}", Object.keys(m.en).filter((k) => JSON.stringify((m.en[k].match(/\{\w+\}/g) ?? []).sort()) !== JSON.stringify((m.hi[k].match(/\{\w+\}/g) ?? []).sort())), []);

let c; const Grab = () => { c = m.lang.useCivic(); return null; };
const use = (p) => { m.renderToString(m.createElement(m.lang.CivicProvider, p, m.createElement(Grab))); return c; };
const en = use({});
eq("days: 11:50 pm to a plain date tomorrow", en.daysUntil("2026-12-30", T("2026-12-29T23:50:00+05:30")), 1);
eq("days: 00:10 am, server still on yesterday", en.daysUntil("2026-12-30", T("2026-12-30T00:10:00+05:30")), 0);
eq("days: UTC timestamp lands on the next Indian day", en.daysUntil("2026-12-29T19:00:00Z", T("2026-12-29T12:00:00+05:30")), 1);
eq("days: bad date", en.daysUntil("soon", T("2026-12-29")), null);
eq("date: plain day never shifts", use({ timeZone: "America/New_York" }).date("2026-12-29"), "29 December 2026");
eq("date: bad", en.date("soon"), "");
eq("Hindi date", use({ lang: "hi" }).date("2026-12-29"), "29 दिसंबर 2026");
const ta = use({ lang: "ta", strings: { back: "பின்" } }); eq("third language falls back", [ta.s("back"), ta.s("next"), ta.t({ en: "a", hi: "b" })], ["பின்", "Continue", "a"]);
console.log(`${ok}/${ok + bad} passed`); process.exit(bad ? 1 : 0);
