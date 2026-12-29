/** Projection shared by the pin map's buttons, its SVG fallback and its WebGL scene. No three.js. */
export type XY = [number, number];
/** GeoJSON geometry, [longitude, latitude]. */
export type AreaShape = { type: "Polygon"; coordinates: number[][][] } | { type: "MultiPolygon"; coordinates: number[][][][] };
export interface Flat { polys: XY[][][]; mid: XY }
export interface View { yaw: number; pitch: number; zoom: number }

/** Outlines on a flat plane, centred, one unit across the longer side. */
export function flatten(shapes: AreaShape[]) {
  const all = shapes.map((s) => (s.type === "Polygon" ? [s.coordinates] : s.coordinates));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of all) for (const p of s) for (const r of p) for (const [x = NaN, y = NaN] of r) if (Number.isFinite(x + y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (!(x1 > x0) || !(y1 > y0)) return null;
  const sq = Math.cos((((y0 + y1) / 2) * Math.PI) / 180) || 1, k = 1 / Math.hypot((x1 - x0) * sq, y1 - y0);
  const to = (lng: number, lat: number): XY => [(lng - (x0 + x1) / 2) * sq * k, (lat - (y0 + y1) / 2) * k];
  const areas: Flat[] = all.map((s) => {
    const polys = s.map((p) => p.map((r) => r.filter((q) => Number.isFinite((q[0] ?? NaN) + (q[1] ?? NaN))).map((q) => to(q[0]!, q[1]!))).filter((r) => r.length > 2)).filter((p) => p.length);
    const mids = polys.map((p) => middle(p)).sort((a, b) => b.a - a.a);
    return { polys, mid: mids[0]?.c ?? [0, 0] };
  });
  return { areas, to };
}
function middle(p: XY[][]): { c: XY; a: number } {
  const r = p[0]!; let a = 0, x = 0, y = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const u = r[j]!, v = r[i]!, f = u[0] * v[1] - v[0] * u[1]; a += f; x += (u[0] + v[0]) * f; y += (u[1] + v[1]) * f; }
  let c: XY = a ? [x / (3 * a), y / (3 * a)] : r[0]!;
  if (a && !inside([p], c)) {
    // Crescent: its middle is outside it. Take the midpoint of the widest crossing at that height.
    const xs = r.flatMap((v, i) => { const u = r[(i + r.length - 1) % r.length]!; return u[1] > c[1] !== v[1] > c[1] ? [u[0] + ((v[0] - u[0]) * (c[1] - u[1])) / (v[1] - u[1])] : []; }).sort((m, n) => m - n);
    let w = -1; const cy = c[1];
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1]! - xs[i]! > w) { w = xs[i + 1]! - xs[i]!; c = [(xs[i]! + xs[i + 1]!) / 2, cy]; }
  }
  return { c, a: Math.abs(a / 2) };
}
export const inside = (polys: XY[][][], p: XY) => polys.some((rings) => { let on = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i]!, b = r[j]!; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) on = !on; } return on; });

/** Map point (x east, y north, z up) to the screen (x right, y down), with depth towards the viewer. */
export function project(x: number, y: number, z: number, v: View): [number, number, number] {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw), X = x * c - y * s, Y = x * s + y * c;
  return [X * v.zoom, -(Y * Math.sin(v.pitch) + z * Math.cos(v.pitch)) * v.zoom, z * Math.sin(v.pitch) - Y * Math.cos(v.pitch)];
}
/** Screen point back to the map at height z. */
export function unproject(sx: number, sy: number, z: number, v: View): XY {
  const X = sx / v.zoom, Y = (-sy / v.zoom - z * Math.cos(v.pitch)) / Math.sin(v.pitch), c = Math.cos(v.yaw), s = Math.sin(v.yaw);
  return [X * c + Y * s, Y * c - X * s];
}
/** Which area is under a screen point: looks through the raised tops and their front walls, nearest first. */
export function pick(sx: number, sy: number, areas: Flat[], heights: number[], v: View): number {
  let best = -1, near = -Infinity;
  areas.forEach((a, i) => { for (let k = 0; k <= 6; k++) { const z = (heights[i]! * k) / 6, p = unproject(sx, sy, z, v); if (inside(a.polys, p)) { const d = project(p[0], p[1], z, v)[2]; if (d > near) { near = d; best = i; } } } });
  return best;
}
export const BASE = 0.016, TOP = 0.2;
/** Height for a value. No value and zero are both low; colour tells them apart. */
export const heightFor = (n: number | null | undefined, max: number) => (typeof n === "number" && Number.isFinite(n) && n > 0 && max > 0 ? BASE + (TOP - BASE) * (n / max) : BASE);
