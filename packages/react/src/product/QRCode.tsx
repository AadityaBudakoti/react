import { useMemo, type CSSProperties, type ReactNode } from "react";
import { cx } from "../utils";
import { encodeQR, type QRLevel } from "./qr";
import "./product.css";

export interface QRCodeProps {
  /** Text or link to encode. */
  value: string;
  /** Says what the code opens ("QR code for the event page"). */
  label: string;
  /** Size in px. Default 200. */
  size?: number;
  /** Damage it can survive: L 7%, M 15%, Q 25%, H 30%. Default "M", or "H" with a logo. */
  level?: QRLevel;
  /** Shape of the dots. The three corner squares follow it. Default "rounded". */
  dots?: "square" | "rounded" | "dot";
  /** Dark colour. Keep it much darker than the background or phones can't read it. Default near-black. */
  color?: string;
  /** Default white, in dark mode too: many scanners can't read inverted codes. */
  background?: string;
  /** Small logo for the middle. It covers part of the code, so keep it simple. */
  logo?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** QR code drawn as one crisp SVG path, with the quiet border scanners need built in. */
export function QRCode({ value, label, size = 200, level, dots = "rounded", color = "#111114", background = "#ffffff", logo, className, style }: QRCodeProps) {
  const lv = level ?? (logo ? "H" : "M");
  const m = useMemo(() => { try { return encodeQR(value, lv); } catch { return null; } }, [value, lv]);
  if (!m) return <div className={cx("lk-qr lk-qr--bad", className)} role="img" aria-label={`${label}: the text is too long for a QR code`} style={{ width: size, height: size, ...style }}>Too long for a QR code</div>;
  const n = m.length, q = 4;
  // Hole for the logo: about 5% of the area, well inside what level H can repair.
  const hole = logo ? Math.max(5, Math.round(n * 0.23) | 1) : 0, h0 = (n - hole) / 2;
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!m[y]![x] || finder(x, y) || (hole && x >= h0 && x < h0 + hole && y >= h0 && y < h0 + hole)) continue;
    d += dots === "square" ? `M${x} ${y}h1v1h-1z` : dots === "dot" ? `M${x + 0.06} ${y + 0.5}a.44 .44 0 1 0 .88 0a.44 .44 0 1 0-.88 0z` : pill(m, x, y, n);
  }
  const r = dots === "square" ? 0 : dots === "dot" ? 3.5 : 2.1;
  return (
    <div className={cx("lk-qr", className)} style={{ width: size, height: size, background, ...style }}>
      <svg viewBox={`${-q} ${-q} ${n + q * 2} ${n + q * 2}`} width="100%" height="100%" role="img" aria-label={label} shapeRendering={dots === "square" ? "crispEdges" : undefined}>
        <path d={d} fill={color} />
        {[[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => (
          <g key={`${x}-${y}`} fill="none">
            <rect x={x! + 0.5} y={y! + 0.5} width="6" height="6" rx={r * 0.86} stroke={color} />
            <rect x={x! + 2} y={y! + 2} width="3" height="3" rx={r * 0.45} fill={color} />
          </g>
        ))}
      </svg>
      {logo && <span className="lk-qr__logo" aria-hidden="true" style={{ width: `${((hole - 1) / (n + q * 2)) * 100}%`, height: `${((hole - 1) / (n + q * 2)) * 100}%` }}>{logo}</span>}
    </div>
  );
}
/** One module whose corners round off only where it has no neighbours, so runs join into pills. */
function pill(m: boolean[][], x: number, y: number, n: number) {
  const on = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && !!m[j]![i];
  const t = on(x, y - 1), b = on(x, y + 1), l = on(x - 1, y), r = on(x + 1, y), k = 0.5;
  const tl = t || l ? 0 : k, tr = t || r ? 0 : k, br = b || r ? 0 : k, bl = b || l ? 0 : k;
  return `M${x + tl} ${y}H${x + 1 - tr}${tr ? `a${k} ${k} 0 0 1 ${k} ${k}` : ""}V${y + 1 - br}${br ? `a${k} ${k} 0 0 1-${k} ${k}` : ""}H${x + bl}${bl ? `a${k} ${k} 0 0 1-${k}-${k}` : ""}V${y + tl}${tl ? `a${k} ${k} 0 0 1 ${k}-${k}` : ""}z`;
}
