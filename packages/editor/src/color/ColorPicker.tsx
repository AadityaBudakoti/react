import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { Popover, cx } from "@aadi-ui/react";
import { Icons } from "../icons";
import "./color.css";

// ---------------------------------------------------------------- colour maths

type HSV = { h: number; s: number; v: number; a: number };

export function hexToHsv(hex: string): HSV | null {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) return null;
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let hue = 0;
  if (d) {
    if (max === r) hue = ((g - b) / d) % 6;
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { h: hue, s: max ? d / max : 0, v: max, a };
}

export function hsvToHex({ h, s, v, a }: HSV): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  const to = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${to(f(5))}${to(f(3))}${to(f(1))}${a < 1 ? to(a) : ""}`;
}

// ---------------------------------------------------------------- palette

const PALETTE: Array<{ name: string; hex: string }> = [
  { name: "Red", hex: "#ff3b30" }, { name: "Orange", hex: "#ff9500" }, { name: "Yellow", hex: "#ffcc00" }, { name: "Green", hex: "#34c759" },
  { name: "Teal", hex: "#30b0c7" }, { name: "Blue", hex: "#007aff" }, { name: "Indigo", hex: "#5856d6" }, { name: "Purple", hex: "#af52de" },
  { name: "Pink", hex: "#ff2d55" }, { name: "Brown", hex: "#a2845e" },
  { name: "Dark Red", hex: "#b3261e" }, { name: "Dark Orange", hex: "#c75c00" }, { name: "Gold", hex: "#b8860b" }, { name: "Dark Green", hex: "#1e7a3a" },
  { name: "Dark Teal", hex: "#0e6b7a" }, { name: "Dark Blue", hex: "#0040dd" }, { name: "Dark Indigo", hex: "#3634a3" }, { name: "Dark Purple", hex: "#7b2fa8" },
  { name: "Dark Pink", hex: "#c1123d" }, { name: "Dark Brown", hex: "#6e5539" },
  { name: "Black", hex: "#000000" }, { name: "Gray 1", hex: "#3a3a3c" }, { name: "Gray 2", hex: "#636366" }, { name: "Gray 3", hex: "#8e8e93" },
  { name: "Gray 4", hex: "#aeaeb2" }, { name: "Gray 5", hex: "#c7c7cc" }, { name: "Gray 6", hex: "#d1d1d6" }, { name: "Gray 7", hex: "#e5e5ea" },
  { name: "Gray 8", hex: "#f2f2f7" }, { name: "White", hex: "#ffffff" },
];
const COLS = 10;

const same = (a: string | null, b: string | null) => (a ?? "").toLowerCase() === (b ?? "").toLowerCase();

// ---------------------------------------------------------------- panel

export interface ColorPanelProps {
  /** Chosen colour (CSS), or null for none. */
  value: string | null;
  /** Called with the new value. */
  onValueChange: (hex: string | null) => void;
  /** Offer "No Colour" (highlights, fills). */
  allowNone?: boolean;
  /** Show the opacity slider. */
  alpha?: boolean;
  /** Recently used colours, shown first. */
  recent?: string[];
  /** Extra class on the root element. */
  className?: string;
}

export function ColorPanel({ value, onValueChange, allowNone, alpha, recent = [], className }: ColorPanelProps) {
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(value ?? "#007aff") ?? { h: 211, s: 1, v: 1, a: 1 });
  const [hexText, setHexText] = useState(value ?? "");
  const areaRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const hasEyeDropper = typeof window !== "undefined" && "EyeDropper" in window;

  // Keep the custom controls in sync when the value changes from outside.
  useEffect(() => {
    const next = value ? hexToHsv(value) : null;
    if (next) {
      // Keep hue when the new colour is grey (hue is undefined there and would jump to 0).
      setHsv((cur) => (next.s === 0 || next.v === 0 ? { ...next, h: cur.h } : next));
    }
    setHexText(value ?? "");
  }, [value]);

  const commitHsv = (next: HSV) => {
    setHsv(next);
    const hex = hsvToHex(alpha ? next : { ...next, a: 1 });
    setHexText(hex);
    onValueChange(hex);
  };

  // --- saturation/brightness area
  const fromPointer = (e: RPointerEvent<HTMLDivElement> | PointerEvent) => {
    const r = areaRef.current!.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const v = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
    commitHsv({ ...hsv, s, v });
  };
  const onAreaKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.shiftKey ? 0.1 : 0.02;
    const map: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
    const m = map[e.key];
    if (!m) return;
    e.preventDefault();
    commitHsv({ ...hsv, s: Math.min(1, Math.max(0, hsv.s + m[0])), v: Math.min(1, Math.max(0, hsv.v + m[1])) });
  };

  // --- swatch grid: arrow keys move in 2D (roving tabindex)
  const all = PALETTE;
  const currentIdx = all.findIndex((p) => same(p.hex, value));
  const [focusIdx, setFocusIdx] = useState(Math.max(0, currentIdx));
  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS };
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    let delta = moves[e.key];
    if (delta === undefined) {
      if (e.key === "Home") delta = -focusIdx;
      else if (e.key === "End") delta = all.length - 1 - focusIdx;
      else return;
    }
    if (rtl && (e.key === "ArrowLeft" || e.key === "ArrowRight")) delta = -delta;
    e.preventDefault();
    const next = Math.min(all.length - 1, Math.max(0, focusIdx + delta));
    setFocusIdx(next);
    gridRef.current?.querySelectorAll<HTMLElement>("[role=radio]")[next]?.focus();
  };

  const pickEyedropper = async () => {
    try {
      const ed = new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper();
      const { sRGBHex } = await ed.open();
      onValueChange(sRGBHex);
    } catch {
      /* user pressed Esc */
    }
  };

  const hueColor = hsvToHex({ h: hsv.h, s: 1, v: 1, a: 1 });

  return (
    <div className={cx("lk-color", className)}>
      {allowNone && (
        <button type="button" className="lk-color__none lk-focusable" aria-pressed={value === null} onClick={() => onValueChange(null)}>
          <span className="lk-swatch lk-swatch--none" aria-hidden="true" />
          No Colour
        </button>
      )}
      <div ref={gridRef} className="lk-color__grid" role="radiogroup" aria-label="Colours" onKeyDown={onGridKey}>
        {all.map((p, i) => (
          <button
            key={p.hex}
            type="button"
            role="radio"
            aria-checked={same(p.hex, value)}
            aria-label={p.name}
            title={p.name}
            tabIndex={i === focusIdx ? 0 : -1}
            className="lk-color__cell"
            onClick={() => {
              setFocusIdx(i);
              onValueChange(p.hex);
            }}
          >
            <span className="lk-swatch" style={{ background: p.hex }} />
          </button>
        ))}
      </div>
      {recent.length > 0 && (
        <div className="lk-color__recent" role="group" aria-label="Recent colours">
          {recent.slice(0, COLS).map((hex) => (
            <button key={hex} type="button" className="lk-color__cell" aria-label={`Recent: ${hex}`} title={hex} onClick={() => onValueChange(hex)}>
              <span className="lk-swatch" style={{ background: hex }} />
            </button>
          ))}
        </div>
      )}
      <div className="lk-color__custom">
        <div
          ref={areaRef}
          className="lk-color__area"
          style={{ background: hueColor }}
          role="slider"
          tabIndex={0}
          aria-label="Saturation and brightness"
          aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
          aria-valuenow={Math.round(hsv.s * 100)}
          onKeyDown={onAreaKey}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            fromPointer(e);
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && fromPointer(e)}
        >
          <span className="lk-color__knob" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hsvToHex({ ...hsv, a: 1 }) }} />
        </div>
        <input
          type="range"
          className="lk-color__hue"
          min={0}
          max={359}
          value={Math.round(hsv.h)}
          aria-label="Hue"
          aria-valuetext={`${Math.round(hsv.h)} degrees`}
          onChange={(e) => commitHsv({ ...hsv, h: Number(e.target.value), s: hsv.s || 1, v: hsv.v || 1 })}
        />
        {alpha && (
          <input
            type="range"
            className="lk-color__alpha"
            min={0}
            max={100}
            value={Math.round(hsv.a * 100)}
            aria-label="Opacity"
            aria-valuetext={`${Math.round(hsv.a * 100)} percent`}
            style={{ ["--lk-alpha-color" as string]: hsvToHex({ ...hsv, a: 1 }) }}
            onChange={(e) => commitHsv({ ...hsv, a: Number(e.target.value) / 100 })}
          />
        )}
        <div className="lk-color__row">
          <label className="lk-color__hex">
            <span>Hex</span>
            <input
              value={hexText}
              spellCheck={false}
              autoComplete="off"
              maxLength={9}
              onChange={(e) => setHexText(e.target.value)}
              onBlur={() => {
                const parsed = hexToHsv(hexText);
                if (parsed) commitHsv(parsed);
                else setHexText(value ?? ""); // invalid: revert
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
          </label>
          {hasEyeDropper && (
            <button type="button" className="lk-color__eyedropper lk-focusable" aria-label="Pick a colour from the screen" onClick={pickEyedropper}>
              <Icons.eyedropper />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- well (trigger)

export interface ColorWellProps extends ColorPanelProps {
  /** Accessible name of the well ("Text colour"). */
  label: string;
  /** Show the swatch as a text-colour "A" with a bar (toolbar style) instead of a circle. */
  kind?: "circle" | "text" | "highlight";
  className?: string;
}

/** macOS-style colour well: shows the current colour, opens the picker. */
export function ColorWell({ label, kind = "circle", className, ...panel }: ColorWellProps) {
  const { value } = panel;
  const name = value === null ? "No colour" : PALETTE.find((p) => same(p.hex, value))?.name ?? value;
  return (
    <Popover label={label} content={<ColorPanel {...panel} />} align="start">
      <button type="button" className={cx("lk-well", className)} data-kind={kind} aria-label={`${label}: ${name}`}>
        {kind === "circle" ? (
          <span className={cx("lk-swatch", value === null && "lk-swatch--none")} style={value ? { background: value } : undefined} />
        ) : (
          <span className="lk-well__glyph">
            {kind === "text" ? <Icons.textColor /> : <Icons.highlight />}
            <span className={cx("lk-well__bar", value === null && "lk-swatch--none")} style={value ? { background: value } : undefined} />
          </span>
        )}
      </button>
    </Popover>
  );
}
