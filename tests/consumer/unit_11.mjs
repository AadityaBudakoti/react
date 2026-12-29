// Batch 11: the landing pack's rules, with no browser. Run from tests/: node consumer/unit_11.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/unit11.mjs");
await build({ entryPoints: [`${root}/packages/landing/src/rules.ts`], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const m = await import(out);
let ok = 0, bad = 0;
const eq = (n, a, b) => { const y = JSON.stringify(a) === JSON.stringify(b); y ? ok++ : bad++; if (!y) console.log("FAIL", n, JSON.stringify(a), "wanted", JSON.stringify(b)); };
const T = [{ upTo: 30, each: 0 }, { upTo: 100, each: 12 }, { upTo: 500, each: 9 }], tot = (q, t = T, mo) => m.priceFor(q, t, mo)?.total ?? null;
eq("graduated at each edge", [0, 1, 30, 31, 100, 101, 500, 501].map((q) => tot(q)), [0, 0, 0, 12, 840, 849, 4440, null]);
eq("volume at each edge", [30, 31, 100, 101].map((q) => tot(q, T, "volume")), [0, 372, 1200, 909]);
eq("no upper limit", tot(1000, [{ upTo: 10, each: 5 }, { upTo: null, each: 1 }]), 1040);
eq("tiers in any order", tot(101, [...T].reverse()), 849);
eq("odd quantities", [-5, 2.9, NaN].map((q) => tot(q, [{ upTo: null, each: 10 }])), [0, 20, 0]);
eq("no tiers", m.priceFor(5, []), null);
eq("paise don't drift", [tot(3, [{ upTo: null, each: 0.1 }]), tot(7, [{ upTo: 3, each: 19.99 }, { upTo: null, each: 0.07 }])], [0.3, 60.25]);
{ let good = true; for (let q = 0; q <= 500; q++) { const r = m.priceFor(q, T); if (r.lines.reduce((a, l) => a + l.units, 0) !== q || Math.abs(r.lines.reduce((a, l) => a + l.total, 0) - r.total) > 1e-9) good = false; } eq("the working always adds up", good, true); }
eq("good addresses", ["asha@example.com", " Asha@Example.co.in ", "a.b+c@sub.example.org", "asha@example.com.", "mailto:asha@example.com", "ａｓｈａ@example.com", "नाम@example.com"].map(m.cleanEmail), ["asha@example.com", "Asha@Example.co.in", "a.b+c@sub.example.org", "asha@example.com", "asha@example.com", "asha@example.com", "नाम@example.com"]);
eq("bad addresses", ["", "asha", "asha@", "@example.com", "asha@example", "a b@example.com", "asha@@example.com", "asha@example..com", "asha@.com", "asha@1.2.3.4"].map(m.cleanEmail), Array(10).fill(null));
eq("slips caught", ["a@gmial.com", "a@gmail.con", "a@gamil.com", "a@gmail.co", "a@yaho.com", "a@outlok.com", "a@hotmial.com", "a@redifmail.com"].map(m.emailTypo), ["a@gmail.com", "a@gmail.com", "a@gmail.com", "a@gmail.com", "a@yahoo.com", "a@outlook.com", "a@hotmail.com", "a@rediffmail.com"]);
eq("real addresses left alone", ["a@gmail.com", "a@GMAIL.com", "a@mail.com", "a@ymail.com", "a@example.org", "a@graphicera.edu", "a@zoho.in", "a@proton.me"].map(m.emailTypo), Array(8).fill(null));
const at = Date.parse("2027-01-26T10:00:00+05:30");
eq("time left", [m.timeLeft(at, at - 90061000), m.timeLeft(at, at - 1), m.timeLeft(at, at), m.timeLeft(at, at + 5), m.timeLeft(NaN, 0)], [{ days: 1, hours: 1, minutes: 1, seconds: 1 }, { days: 0, hours: 0, minutes: 0, seconds: 1 }, null, null, null]);
console.log(`${ok}/${ok + bad} passed`); process.exit(bad ? 1 : 0);
