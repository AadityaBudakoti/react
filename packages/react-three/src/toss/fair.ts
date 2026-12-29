/** Fair whole numbers from 0 to n-1, from the browser's secure random source. Biased leftovers are thrown away and drawn again. */
export function fairInt(n: number, draw: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0]!): number {
  if (!(n >= 1)) return 0;
  const lim = Math.floor(2 ** 32 / n) * n;
  let v = draw();
  while (v >= lim) v = draw();
  return v % n;
}
/** Height of a toss from 0 to 1 and back, with two smaller bounces. */
export function bounce(t: number): number {
  for (const [a, b, h] of [[0, 0.56, 1], [0.56, 0.82, 0.2], [0.82, 1, 0.045]] as const) if (t < b) { const u = (t - a) / (b - a); return 4 * h * u * (1 - u); }
  return 0;
}
/** Turning slows as it lands and has stopped by the last bounce. */
export const settle = (t: number) => { const u = Math.min(1, t / 0.86); return 1 - (1 - u) ** 2.4; };
