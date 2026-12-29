// Batch 10: the 3D set's maths and fairness, with no browser. Run from tests/: node consumer/unit_10.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/unit10.mjs"), P = `${root}/packages/react-three/src`;
await build({ stdin: { contents: `export * from "${P}/globe/geo.ts"; export * from "${P}/toss/fair.ts"; export { flatten, project, unproject, pick, heightFor, BASE, TOP } from "${P}/pin-map/pmap-geo.ts";`, resolveDir: root, loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const m = await import(out);
let ok = 0, bad = 0;
const t = (name, c, x = "") => { c ? ok++ : bad++; if (!c) console.log("FAIL", name, x); };
const near = (a, b, e = 1e-6) => a.every((x, i) => Math.abs(x - b[i]) < e);
// Globe
t("facing place is at the centre", near(m.turn(m.toVec(78, 30), 78, 30), [0, 0, 1]));
t("east is right, north is up", m.turn(m.toVec(90, 30), 78, 30)[0] > 0 && m.turn(m.toVec(78, 40), 78, 30)[1] > 0);
t("far side is behind", m.turn(m.toVec(-102, -30), 78, 30)[2] < -0.99);
t("longitudes wrap", m.wrapLng(190) === -170 && m.wrapLng(-540) === -180);
t("bad places", !m.goodPlace({ lng: 0, lat: 91 }) && !m.goodPlace({ lng: NaN, lat: 0 }) && m.goodPlace({ lng: 400, lat: 0 }));
const arc = (a, b) => m.arcPoints(m.toVec(...a), m.toVec(...b));
t("same place has no arc", arc([10, 10], [10, 10]).length === 0 && arc([180, 5], [-180, 5]).length === 0);
const pac = arc([170, 0], [-170, 0]); t("date line: goes the short way", pac.every((p) => p[2] < -0.9));
for (const [n, a, b] of [["opposites", [78, 30], [-102, -30]], ["pole to pole", [0, 90], [0, -90]], ["opposites on the equator", [0, 0], [180, 0]]]) { const p = arc(a, b); t(`${n}: ends right, never through the ground`, near(p[0], m.toVec(...a), 1e-6) && near(p[48], m.toVec(...b), 1e-6) && p.every((q) => Math.hypot(...q) > 0.9999 && Math.hypot(...q) < 1.29), p[48]); }
const d = m.landDots(), landAt = (lng, lat) => { const v = m.toVec(lng, lat); let b = 9; for (let i = 0; i < d.length; i += 3) b = Math.min(b, Math.hypot(d[i] - v[0], d[i + 1] - v[1], d[i + 2] - v[2])); return b < 0.022; };
t("land where there is land, sea where there is sea", [[78, 25], [13, 52], [-100, 40], [25, 0], [134, -25]].every((p) => landAt(...p)) && ![[-30, 30], [80, -20], [-140, 0], [88, 12]].some((p) => landAt(...p)));
// Dice and coin
for (const n of [2, 6]) { const c = Array(n).fill(0), N = 120000; for (let i = 0; i < N; i++) c[m.fairInt(n)]++; const chi = c.reduce((a, x) => a + (x - N / n) ** 2 / (N / n), 0); t(`fair for ${n}`, chi < 30, [c, chi]); }
let k = 0; const seq = [2 ** 32 - 1, 2 ** 32 - 2, 7]; t("biased leftovers are drawn again", m.fairInt(6, () => seq[k++]) === 1 && k === 3);
t("toss starts and ends on the table", m.bounce(0) === 0 && m.bounce(1) === 0 && Math.max(...Array.from({ length: 101 }, (_, i) => m.bounce(i / 100))) <= 1 && Array.from({ length: 101 }, (_, i) => m.bounce(i / 100)).every((x) => x >= 0));
t("turning ends exactly on the face", m.settle(1) === 1 && m.settle(0) === 0);
// Pin map
const sq = (x, y) => ({ type: "Polygon", coordinates: [[[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x, y]]] }), g = m.flatten([sq(0, 0), sq(1, 0), sq(0, 1), sq(1, 1)]);
t("nothing to draw", m.flatten([]) === null && m.flatten([{ type: "Polygon", coordinates: [[[1, 1], [1, 1]]] }]) === null);
const v = { yaw: -0.42, pitch: 0.86, zoom: 500 }, q = m.project(0.1, -0.2, 0.05, v), r = m.unproject(q[0], q[1], 0.05, v); t("screen and map agree both ways", near(r, [0.1, -0.2]));
const hs = [m.BASE, m.TOP, m.BASE, m.BASE]; t("every area is found at its own top", g.areas.every((a, i) => { const p = m.project(...a.mid, hs[i], v); return m.pick(p[0], p[1], g.areas, hs, v) === i; }));
{ const p = m.project(g.areas[1].mid[0], g.areas[1].polys[0][0][0][1], m.TOP / 2, v); t("a tall area's front wall belongs to it", m.pick(p[0], p[1], g.areas, hs, v) === 1); }
t("outside finds nothing", m.pick(900, 900, g.areas, hs, v) === -1);
t("heights", m.heightFor(null, 5) === m.BASE && m.heightFor(0, 5) === m.BASE && m.heightFor(5, 5) === m.TOP && m.heightFor(-3, 5) === m.BASE && m.heightFor(3, 0) === m.BASE);
const c = m.flatten([{ type: "Polygon", coordinates: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 3], [3, 3], [3, 1], [0, 1], [0, 0]]] }]); t("a crescent's label sits on it", m.pick(...m.project(...c.areas[0].mid, m.BASE, v).slice(0, 2), c.areas, [m.BASE], v) === 0, c.areas[0].mid);
console.log(`${ok}/${ok + bad} passed`); process.exit(bad ? 1 : 0);
