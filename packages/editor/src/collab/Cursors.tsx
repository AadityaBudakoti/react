import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import type { Person } from "../title-bar/TitleBar";
import type { Rect } from "../floating/FloatingToolbar";
import "./collab.css";

export interface RemoteCursor {
  person: Person;
  /** Caret rectangle, in the overlay's coordinate space. null = not in this document view. */
  caret: Rect | null;
  /** Selection rectangles (one per line), same space. */
  selection?: Rect[];
  /** ms since epoch of their last activity. Labels fade after `idleAfter`. */
  lastActive?: number;
}

export interface CollabCursorsProps {
  /** Other people's cursors and selections, with names and colours. */
  cursors: RemoteCursor[];
  /** Hide name labels after this long without activity (ms). Default 4000. */
  idleAfter?: number;
  /** Fixed "now" for tests/SSR. */
  now?: number;
  /** Extra class on the root element. */
  className?: string;
}

const MAX_LABEL = 22;

/** Black or white, whichever reads better (WCAG contrast) on a #rrggbb colour. */
export function readableOn(color: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return "#fff";
  const n = parseInt(m[1]!, 16);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? "#000" : "#fff";
}

/**
 * Overlay that draws other people's carets, selections and name labels. Put it
 * inside the scrolled content, positioned over the page (position: absolute; inset: 0).
 * The engine supplies rectangles; this only draws them.
 */
export function CollabCursors({ cursors, idleAfter = 4000, now, className }: CollabCursorsProps) {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (now !== undefined) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [now]);
  const t = now ?? (tick >= 0 ? Date.now() : 0);


  return (
    <div className={cx("lk-cursors", className)} aria-hidden="true">
      {cursors.map(({ person, caret, selection, lastActive }) => {
        const color = person.color ?? "#007aff";
        const idle = lastActive !== undefined && t - lastActive > idleAfter;
        const name = person.name.length > MAX_LABEL ? `${person.name.slice(0, MAX_LABEL - 1)}…` : person.name;
        return (
          <div key={person.id} className="lk-cursor" style={{ ["--lk-cursor" as string]: color, ["--lk-cursor-text" as string]: readableOn(color) }}>
            {selection?.map((r, i) => (
              <span key={i} className="lk-cursor__sel" style={{ left: r.x, top: r.y, width: r.width, height: r.height }} />
            ))}
            {caret && (
              <motion.span
                className="lk-cursor__caret"
                initial={false}
                animate={{ x: caret.x, y: caret.y, height: caret.height }}
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 700, damping: 50, mass: 0.6 }}
              >
                <span className="lk-cursor__flag" data-idle={idle || undefined} data-below={caret.y < 22 || undefined}>
                  {name}
                </span>
              </motion.span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export interface CursorEdgeMarkersProps {
  /** Cursors to point at when they are off screen. */
  cursors: RemoteCursor[];
  /** Visible part of the content, in the same space as the carets (scrollTop, clientHeight). */
  viewport: { top: number; height: number };
  /** Called with the person's id when a marker is pressed. */
  onJump: (personId: string) => void;
  /** Which edge. Put the "top" one first inside the scroll container and the "bottom" one last. */
  side: "top" | "bottom";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * “Priya ↑ / Marcus ↓” pills for collaborators outside the visible area. Render it
 * as a direct child of the scroll container (it uses sticky positioning).
 */
export function CursorEdgeMarkers({ cursors, viewport, onJump, side, className }: CursorEdgeMarkersProps) {
  const reduced = useReducedMotion();
  const above = cursors.filter((c) => c.caret && c.caret.y + c.caret.height < viewport.top + 4);
  const below = cursors.filter((c) => c.caret && c.caret.y > viewport.top + viewport.height - 20);
  const pill = (c: RemoteCursor, dir: "up" | "down") => (
    <motion.button
      key={c.person.id}
      type="button"
      className="lk-cursor-edge__btn"
      style={{ ["--lk-cursor" as string]: c.person.color ?? "#007aff", ["--lk-cursor-text" as string]: readableOn(c.person.color ?? "#007aff") }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: dir === "up" ? -6 : 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      aria-label={`${c.person.name} is ${dir === "up" ? "above" : "below"}. Go to their cursor.`}
      onClick={() => onJump(c.person.id)}
    >
      {c.person.name.split(" ")[0]} {dir === "up" ? "↑" : "↓"}
    </motion.button>
  );
  return (
    <div className={cx("lk-cursor-edge", className)} data-side={side}>
      <AnimatePresence>{side === "top" ? above.map((c) => pill(c, "up")) : below.map((c) => pill(c, "down"))}</AnimatePresence>
    </div>
  );
}
