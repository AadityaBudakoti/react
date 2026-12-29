/** Sphere maths shared by the globe's buttons, its 2D fallback and its WebGL scene. No three.js. */
import { LAND_BITS, LAND_POINTS } from "./land";
export type V3 = [number, number, number];
const D = Math.PI / 180;

/** Longitude to -180..180. */
export const wrapLng = (l: number) => ((((l + 180) % 360) + 360) % 360) - 180;
/** A usable place: finite, and a latitude that exists. */
export const goodPlace = (p: { lng: number; lat: number }) => Number.isFinite(p.lng) && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90;
export const toVec = (lng: number, lat: number): V3 => [Math.cos(lat * D) * Math.sin(lng * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lng * D)];
/** Turns a point so (lng, lat) of the view faces the viewer: x right, y up, z towards them. */
export function turn(v: V3, lng: number, lat: number): V3 {
  const a = -lng * D, b = lat * D, x = v[0] * Math.cos(a) + v[2] * Math.sin(a), z = v[2] * Math.cos(a) - v[0] * Math.sin(a);
  return [x, v[1] * Math.cos(b) - z * Math.sin(b), v[1] * Math.sin(b) + z * Math.cos(b)];
}

/** Points along the shortest way round, lifted off the surface: higher for longer trips. Empty when both ends are the same place. */
export function arcPoints(from: V3, to: V3, n = 48): V3[] {
  const dot = Math.max(-1, Math.min(1, from[0] * to[0] + from[1] * to[1] + from[2] * to[2])), ang = Math.acos(dot);
  if (ang < 1e-4) return [];
  let side: V3;
  if (ang > Math.PI - 1e-3) {
    // Exact opposites: every way round is as short as any other, so go over the pole (or the equator, from a pole).
    const up: V3 = Math.abs(from[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], k = up[0] * from[0] + up[1] * from[1] + up[2] * from[2];
    side = [up[0] - from[0] * k, up[1] - from[1] * k, up[2] - from[2] * k];
  } else side = [to[0] - from[0] * dot, to[1] - from[1] * dot, to[2] - from[2] * dot];
  const len = Math.hypot(...side) || 1, lift = 0.03 + 0.25 * (ang / Math.PI);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = ang * t, c = Math.cos(a), s = Math.sin(a) / len, r = 1 + lift * Math.sin(Math.PI * t);
    return [(from[0] * c + side[0] * s) * r, (from[1] * c + side[1] * s) * r, (from[2] * c + side[2] * s) * r];
  });
}

let dots: Float32Array | null = null;
/** Unit vectors of every land dot, as x, y, z triples. */
export function landDots(): Float32Array {
  if (dots) return dots;
  const raw = atob(LAND_BITS), g = Math.PI * (3 - Math.sqrt(5)), out: number[] = [];
  for (let i = 0; i < LAND_POINTS; i++) {
    if (!((raw.charCodeAt(i >> 3) >> (i & 7)) & 1)) continue;
    const y = 1 - (2 * (i + 0.5)) / LAND_POINTS, r = Math.sqrt(1 - y * y), l = ((i * g) % (2 * Math.PI)) - Math.PI;
    out.push(r * Math.sin(l), y, r * Math.cos(l));
  }
  return (dots = new Float32Array(out));
}
