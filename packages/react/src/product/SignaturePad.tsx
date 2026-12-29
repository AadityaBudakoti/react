import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, forwardRef, type CSSProperties, type PointerEvent } from "react";
import { cx } from "../utils";
import { Button } from "../button/Button";
import "./product.css";

type Pt = [x: number, y: number, t: number, p: number];
export interface SignatureHandle {
  clear: () => void;
  undo: () => void;
  isEmpty: () => boolean;
  /** Transparent SVG source, cropped to the signature. "" when empty. */
  toSVG: () => string;
  /** PNG data URL, cropped, at `scale` pixels per CSS px. "" when empty. */
  toPNG: (scale?: number) => string;
}
export interface SignaturePadProps {
  /** Accessible name and visible hint. Default "Sign here". */
  label?: string;
  /** Called after each stroke, clear, undo or typed change with whether anything is there. */
  onValueChange?: (state: { empty: boolean; typed: string | null }) => void;
  /** Let people type their name instead, for anyone who can't draw. Default true. */
  allowTyping?: boolean;
  /** Pen width in px. Default 2.6. */
  penWidth?: number;
  /** Default 180. */
  height?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const mid = (a: Pt, b: Pt) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
/** Outline of one stroke: thinner when fast, thicker when slow or pressed. */
function outline(pts: Pt[], w: number): string {
  if (pts.length < 3) { const [x, y] = pts[0]!; const r = w * 0.75; return `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0-${r * 2} 0z`; }
  let width = w;
  const L: string[] = [], R: string[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, p = pts[i]!;
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const speed = len / Math.max(1, b[2] - a[2]);
    const want = p[3] > 0 && p[3] !== 0.5 ? w * (0.4 + p[3] * 1.3) : w * Math.max(0.42, 1.25 - speed * 0.42);
    width += (want - width) * 0.3;
    const taper = Math.min(1, (i + 1) / 4, (pts.length - i) / 4), h = (width / 2) * (0.35 + 0.65 * taper);
    const nx = (-dy / len) * h, ny = (dx / len) * h;
    L.push(`${(p[0] + nx).toFixed(1)} ${(p[1] + ny).toFixed(1)}`);
    R.push(`${(p[0] - nx).toFixed(1)} ${(p[1] - ny).toFixed(1)}`);
  }
  return `M${L.join("L")}L${R.reverse().join("L")}z`;
}

/** Sign with a finger, pen or mouse, or type your name. Exports cropped SVG or PNG. */
export const SignaturePad = forwardRef<SignatureHandle, SignaturePadProps>(function SignaturePad({ label = "Sign here", onValueChange, allowTyping = true, penWidth = 2.6, height = 180, disabled, className, style }, ref) {
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const [live, setLive] = useState<Pt[] | null>(null);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const svg = useRef<SVGSVGElement>(null);
  const cur = useRef<Pt[] | null>(null);
  const id = useId();
  const empty = typing ? !typed.trim() : !strokes.length;
  const cb = useRef(onValueChange);
  cb.current = onValueChange;
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } cb.current?.({ empty, typed: typing ? typed : null }); }, [empty, typing, typed, strokes]);

  const clear = useCallback(() => { setStrokes([]); setTyped(""); }, []);
  const undo = useCallback(() => setStrokes((s) => s.slice(0, -1)), []);
  const build = useCallback((scale = 1) => {
    if (empty) return null;
    if (typing) {
      const w = Math.ceil(typed.length * 24 + 24);
      const safe = typed.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
      return { w, h: 64, src: `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${64 * scale}" viewBox="0 0 ${w} 64"><text x="12" y="44" font-family="'Snell Roundhand','Segoe Script','Brush Script MT',cursive" font-size="38" fill="#111114">${safe}</text></svg>` };
    }
    const all = strokes.flat(), pad = penWidth * 2;
    const x = Math.min(...all.map((p) => p[0])) - pad, y = Math.min(...all.map((p) => p[1])) - pad;
    const w = Math.max(...all.map((p) => p[0])) - x + pad, h = Math.max(...all.map((p) => p[1])) - y + pad;
    return { w, h, src: `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="${x} ${y} ${w} ${h}"><path fill="#111114" d="${strokes.map((s) => outline(s, penWidth)).join("")}"/></svg>`, x, y };
  }, [empty, typing, typed, strokes, penWidth]);
  useImperativeHandle(ref, () => ({
    clear, undo, isEmpty: () => empty,
    toSVG: () => build()?.src ?? "",
    toPNG: (scale = 2) => {
      const b = build();
      if (!b) return "";
      const c = document.createElement("canvas");
      c.width = Math.ceil(b.w * scale);
      c.height = Math.ceil(b.h * scale);
      const g = c.getContext("2d")!;
      g.scale(scale, scale);
      g.fillStyle = "#111114";
      if (typing) { g.font = "38px 'Snell Roundhand','Segoe Script','Brush Script MT',cursive"; g.fillText(typed, 12, 44); }
      else { g.translate(-b.x!, -b.y!); for (const s of strokes) g.fill(new Path2D(outline(s, penWidth))); }
      return c.toDataURL("image/png");
    },
  }), [clear, undo, empty, build, typing, typed, strokes, penWidth]);

  const at = (e: { clientX: number; clientY: number; timeStamp: number; pressure: number; pointerType: string }): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top, e.timeStamp, e.pointerType === "pen" ? e.pressure : 0];
  };
  const add = (e: PointerEvent) => {
    if (!cur.current) return;
    // Coalesced events give the points between frames, so quick curves stay round.
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const v of evs.length ? evs : [e.nativeEvent]) {
      const p = at(v), l = cur.current[cur.current.length - 1]!;
      if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.2) { const m = mid(l, p); cur.current.push([m[0], m[1], (l[2] + p[2]) / 2, p[3]]); }
    }
    setLive([...cur.current]);
  };
  const end = () => {
    const s = cur.current;
    cur.current = null;
    setLive(null);
    if (s) setStrokes((x) => [...x, s]);
  };
  return (
    <div className={cx("lk-sign", className)} data-disabled={disabled || undefined} style={style}>
      <div className="lk-sign__box" style={{ height }}>
        {typing ? (
          <input id={id} className="lk-sign__type" value={typed} disabled={disabled} onChange={(e) => setTyped(e.target.value)} placeholder="Type your full name" aria-label={`${label}: type your full name`} autoComplete="name" />
        ) : (
          <svg
            ref={svg}
            role="img"
            aria-label={`${label}${strokes.length ? ", signed" : ", empty"}`}
            onPointerDown={(e) => { if (disabled || e.button !== 0 || cur.current) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ } cur.current = [at(e.nativeEvent)]; setLive([...cur.current]); }}
            onPointerMove={add}
            onPointerUp={end}
            onPointerCancel={end}
          >
            {strokes.map((s, i) => <path key={i} d={outline(s, penWidth)} />)}
            {live && <path d={outline(live, penWidth)} />}
          </svg>
        )}
        <span className="lk-sign__line" data-hide={!empty || !!live || undefined} aria-hidden="true">{!typing && label}</span>
      </div>
      <div className="lk-sign__bar">
        {allowTyping && <Button size="sm" variant="plain" disabled={disabled} onClick={() => setTyping((t) => !t)}>{typing ? "Draw instead" : "Type instead"}</Button>}
        <span style={{ flex: 1 }} />
        {!typing && <Button size="sm" variant="plain" disabled={disabled || !strokes.length} onClick={undo}>Undo</Button>}
        <Button size="sm" variant="plain" disabled={disabled || empty} onClick={clear}>Clear</Button>
      </div>
      <span className="lk-sr-only" role="status">{empty ? "" : "Signature added"}</span>
    </div>
  );
});
