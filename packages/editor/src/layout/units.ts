export type Unit = "in" | "cm" | "mm" | "pt";
/** CSS px per unit (96 dpi). */
export const PX: Record<Unit, number> = { in: 96, cm: 96 / 2.54, mm: 96 / 25.4, pt: 96 / 72 };
export const toPx = (v: number, u: Unit) => v * PX[u];
export const fromPx = (px: number, u: Unit) => px / PX[u];
/** Snap step in px for dragging (1/8 in, 0.25 cm). */
export const snapPx = (u: Unit) => (u === "in" ? 12 : u === "pt" ? 6 : PX.cm / 4);
export function formatLength(px: number, u: Unit, digits = u === "in" ? 2 : u === "pt" ? 0 : 1): string {
  const v = fromPx(px, u);
  const n = Number(v.toFixed(digits));
  return `${Object.is(n, -0) ? 0 : n}${u === "in" ? "″" : ` ${u}`}`;
}
