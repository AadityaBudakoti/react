/** MoodTiles: genre / mood tiles with generated gradient art in a responsive grid. */
import type { CSSProperties } from "react";
import { cx } from "@lib/react";
import { ART_PALETTES } from "./art";
import { hashString, useRove } from "./shared";

/** One tile. */
export interface MoodTile {
  /** Value. */
  id: string;
  /** Label ("Feel-good", "Edge of your seat"). */
  label: string;
  /** Short line under the label ("Comfort comedies"). */
  description?: string;
  /** Two colours for the art. Default by id. */
  colors?: [string, string];
}

/** Props for `MoodTiles`. */
export interface MoodTilesProps {
  /** Tiles in order. */
  items: MoodTile[];
  /** Opens a mood. */
  onSelect?: (tile: MoodTile) => void;
  /** Accessible name of the grid. Default "Moods and genres". */
  label?: string;
  /** Minimum tile width in px (the grid fills the row). Default 160. */
  minWidth?: number;
  /** Extra class on the root element. */
  className?: string;
}

function Art({ id, colors }: { id: string; colors?: [string, string] }) {
  const h = hashString(id);
  const pal = ART_PALETTES[h % ART_PALETTES.length]!;
  const [a, b] = colors ?? [pal[0], pal[1]];
  const shape = h % 4;
  return (
    <svg className="lkm-mood__art" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`m${h}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="160" height="100" fill={`url(#m${h})`} />
      {shape === 0 && <circle cx={120 + (h % 20)} cy="30" r="34" fill="#fff" opacity="0.22" />}
      {shape === 1 && <path d="M0 80 Q40 50 80 70 T160 60 V100 H0Z" fill="#000" opacity="0.18" />}
      {shape === 2 && (
        <g fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="3">
          <circle cx="130" cy="25" r="16" />
          <circle cx="130" cy="25" r="30" />
          <circle cx="130" cy="25" r="44" />
        </g>
      )}
      {shape === 3 && <path d="M100 0 L160 0 L160 100 L60 100Z" fill="#fff" opacity="0.14" />}
      <rect width="160" height="100" fill="url(#lkm-mood-scrim)" />
      <defs>
        <linearGradient id="lkm-mood-scrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.3" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * A responsive grid of mood / genre tiles. One Tab stop with arrow keys in all four directions;
 * labels sit on a dark scrim so they pass 4.5:1 on any generated colour.
 */
export function MoodTiles({ items, onSelect, label = "Moods and genres", minWidth = 160, className }: MoodTilesProps) {
  const rove = useRove<HTMLUListElement>(items.map((m) => m.id), { mode: "grid" });
  if (!items.length) return null;
  return (
    <ul ref={rove.ref} className={cx("lkm-moods", className)} aria-label={label} style={{ "--lkm-mood-min": `${minWidth}px` } as CSSProperties} onFocus={rove.onFocus} onKeyDown={rove.onKeyDown} data-lkm-row="">
      {items.map((m) => (
        <li key={m.id}>
          <button type="button" className="lkm-mood" data-rove={m.id} tabIndex={rove.tabIndex(m.id)} onClick={() => onSelect?.(m)}>
            <Art id={m.id} colors={m.colors} />
            <span className="lkm-mood__t">{m.label}</span>
            {m.description && <span className="lkm-mood__d">{m.description}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
