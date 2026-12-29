// Batch 12: the health pack's rules, with no browser. Run from tests/: node consumer/unit_12.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/unit12.mjs"), out2 = resolve(here, "../.out/unit12s.mjs");
for (const [f, o] of [["rules", out], ["strings", out2]]) await build({ entryPoints: [`${root}/packages/health/src/${f}.ts`], bundle: true, format: "esm", platform: "node", outfile: o, logLevel: "error" });
const m = await import(out), w = await import(out2);
let ok = 0, bad = 0;
const eq = (n, a, b) => { const y = JSON.stringify(a) === JSON.stringify(b); y ? ok++ : bad++; if (!y) console.log("FAIL", n, JSON.stringify(a), "wanted", JSON.stringify(b)); };
const D = (t, r) => eq(`dose ${t}`, m.safeDose(t), r);
D("5.0 mg", "5 mg"); D(".5mg", "0.5 mg"); D("0.50 mg", "0.5 mg"); D("10 mg", "10 mg"); D("100 mg", "100 mg"); D("50 µg", "50 micrograms"); D("50μg", "50 micrograms"); D("1 mcg", "1 microgram"); D("10U", "10 units"); D("1 unit", "1 unit"); D("5 cc", "5 ml"); D("2 gm", "2 g");
D("60000 IU", "60,000 international units"); D("60,000 IU", "60,000 international units"); D("1,000 mg", "1,000 mg"); D("1,00,000 units", "1,00,000 units"); D("1,5 mg", "1,5 mg"); D("0.0625 mg", "0.0625 mg"); D("5 mg/5 ml", "5 mg/5 ml"); D("500 mg + 125 mg", "500 mg + 125 mg"); D("1 tablet", "1 tablet"); D("5 gummies", "5 gummies"); D("2 mg.", "2 mg."); D("5% cream", "5% cream"); D("", "");
{ let good = true; for (let i = 1; i <= 200000; i += 7) { const v = i / 1000, r = m.safeDose(`${v} mg`); if (Number(r.replace(/[, a-z]/g, "")) !== v) good = false; } eq("the amount never changes", good, true); }
const P = m.parsePattern;
eq("patterns", ["1-0-1", "1 - 1 - 1", "½-0-1½", "1/2-0-1/2", "1–0–1", "1+0+1", "1-1-1-1", "१-०-१", "0.5-0-0.5"].map(P), [[1, 0, 1], [1, 1, 1], [0.5, 0, 1.5], [0.5, 0, 0.5], [1, 0, 1], [1, 0, 1], [1, 1, 1, 1], [1, 0, 1], [0.5, 0, 0.5]]);
eq("never guesses", ["OD", "BD", "TDS", "HS", "SOS", "1-0", "1-0-1-0-1", "10-0-10", "0-0-0", "1-x-1", "", "--", "1-0-1 x 5 days"].map(P), Array(13).fill(null));
eq("amounts", [1, 0.5, 1.5, 0.25, 2.75, 0, 0.3].map(m.amountText), ["1", "½", "1½", "¼", "2¾", "0", "0.3"]);
const A = (b, t) => { const a = m.ageOn(b, t); return a && `${a.n} ${a.unit}`; };
eq("ages", [A("2026-12-29", "2026-12-29"), A("2026-12-01", "2026-12-29"), A("2026-11-29", "2026-12-29"), A("2025-01-30", "2026-12-29"), A("2024-12-29", "2026-12-29"), A("1962-12-30", "2026-12-29"), A("1962-12-29", "2026-12-29"), A("2004-02-29", "2027-02-28"), A("2027-01-01", "2026-12-29"), A("1990-02-30", "2026-12-29"), A("", "2026-12-29"), A("1990", "2026-12-29")], ["0 day", "28 day", "1 month", "22 month", "2 year", "63 year", "64 year", "22 year", null, null, null, null]);
const now = Date.parse("2026-12-29T00:30:00+05:30"), h = 36e5;
eq("as needed: midnight doesn't reset it", m.asNeededState([now - h, now - 5 * h, now - 9 * h], now, { maxPerDay: 3 }).over, true);
eq("as needed: 24 hours to the minute", [m.asNeededState([now - 24 * h + 1], now, {}).count, m.asNeededState([now - 24 * h], now, {}).count], [1, 0]);
eq("as needed: gap", [m.asNeededState([now - 3 * h], now, { hoursApart: 4 }).until, m.asNeededState([now - 4 * h], now, { hoursApart: 4 }).until], [now + h, null]);
eq("as needed: future and broken times ignored", m.asNeededState([now + 5 * h, "rubbish", null], now, { maxPerDay: 1 }), { count: 0, last: null, over: false, until: null });
eq("as needed: none allowed", m.asNeededState([], now, { maxPerDay: 0 }).over, true);
const S = (...a) => { const r = m.checkSlip(...a); return r.kind + (r.other ? `:${r.other.unit}` : ""); };
eq("slips", [S("bp", 120, "mmHg", 80), S("bp", 80, "mmHg", 120), S("bp", 1200, "mmHg", 80), S("bp", 120, "mmHg", 8), S("bp", 120, "mmHg", 120), S("glucose", 110, "mg/dL"), S("glucose", 6.1, "mg/dL"), S("glucose", 110, "mmol/L"), S("temp", 98.6, "°F"), S("temp", 98.6, "°C"), S("temp", 37, "°F"), S("temp", 986, "°F"), S("weight", 61, "kg"), S("weight", 610, "kg"), S("spo2", 101, "%"), S("pulse", 0, "bpm")], ["ok", "swapped", "unlikely", "unlikely", "unlikely", "ok", "unlikely:mmol/L", "unlikely:mg/dL", "ok", "unlikely:°F", "unlikely:°C", "unlikely", "ok", "unlikely:lb", "unlikely", "unlikely"]);
eq("very ill is not a slip", [S("bp", 220, "mmHg", 130), S("bp", 70, "mmHg", 40), S("glucose", 35, "mg/dL"), S("glucose", 600, "mg/dL"), S("temp", 106, "°F"), S("spo2", 70, "%")], Array(6).fill("ok"));
eq("numbers", ["120", " 98,6 ", "98.6", ".5", "१२०", "12a", "", "1.2.3", "-5", "1e3"].map((x) => { const n = m.readNumber(x); return Number.isNaN(n) ? null : n; }), [120, 98.6, 98.6, 0.5, 120, null, null, null, null, null]);
{ const g = m.VITALS.glucose.units[1], t = m.VITALS.temp.units[1]; eq("units there and back", [+g.toMain(5.55).toFixed(1), +t.toMain(37).toFixed(1), +t.fromMain(98.6).toFixed(1), +g.fromMain(g.toMain(7)).toFixed(6)], [100, 98.6, 37, 7]); }
eq("against the lab's range", [[12, 12, 15], [15, 12, 15], [11.99, 12, 15], [15.01, 12, 15], [96, undefined, 100], [3, 5], [5, undefined, undefined], ["<0.01", 0, 1], [undefined, 1, 2], [NaN, 1, 2], [0, 0, 1]].map((a) => m.against(...a)), ["in", "in", "below", "above", "in", "below", null, null, null, null, "in"]);
eq("ABHA", ["", "12-3456-7890-1234", "12 3456 7890 1234", "१२-३४५६-७८९०-१२३४", "1234 5678 9012", "123", "123456789012345"].map((x) => m.readAbha(x).state), ["empty", "ok", "ok", "ok", "aadhaar", "short", "long"]);
eq("ABHA grouping", ["12345678901234", "123", "12"].map(m.abhaText), ["12-3456-7890-1234", "12-3", "12"]);
eq("part of day", [0, 239, 240, 719, 720, 1019, 1020, 1229, 1230].map(m.partOfDay), ["night", "night", "morning", "morning", "afternoon", "afternoon", "evening", "evening", "night"]);
eq("impossible dates", ["2026-02-30", "rubbish", "", null].map(m.toMs), [null, null, null, null]);
eq("Hindi has every label", Object.keys(w.en).filter((k) => !w.hi[k]), []);
eq("same blanks to fill in both", Object.keys(w.en).filter((k) => JSON.stringify((w.en[k].match(/\{\w+\}/g) ?? []).sort()) !== JSON.stringify((w.hi[k].match(/\{\w+\}/g) ?? []).sort())), []);
eq("never says normal, abnormal or missed", Object.values(w.en).filter((x) => /normal|missed|diagnos/i.test(x)), []);
console.log(`${ok}/${ok + bad} passed`); process.exit(bad ? 1 : 0);
