import { useEffect, useLayoutEffect, useRef, useState } from "react";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
import { motion } from "motion/react";
import { cx, useReducedMotion } from "@lib/react";
import type { Rect } from "../floating/FloatingToolbar";
import "./mobile.css";

export interface SelectionHandlesProps {
  /** Rect of the first and last character of the selection, in the overlay's space. */
  start: Rect | null;
  /** Viewport rectangle of the selection's end, or null. */
  end: Rect | null;
  /** Called while dragging with the point (overlay space) the handle is at. */
  onDrag: (which: "start" | "end", point: { x: number; y: number }) => void;
  /** Called when a handle is let go. */
  onDragEnd?: (which: "start" | "end") => void;
  /** Any CSS colour for the handles. Defaults to the accent. */
  color?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Large touch handles at both ends of a text selection (iOS style lollipops).
 * The touch target is 44 × 44 even though the knob is small, and the drag point is
 * offset upward so your finger doesn't hide the text you're selecting.
 */
export function SelectionHandles({ start, end, onDrag, onDragEnd, color = "var(--lk-accent)", className }: SelectionHandlesProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<"start" | "end" | null>(null);

  const begin = (which: "start" | "end") => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    setDragging(which);
    const box = ref.current!.getBoundingClientRect();
    const r = which === "start" ? start! : end!;
    // Keep the original grab offset so the handle doesn't jump under the finger.
    const grabDx = e.clientX - box.left - r.x;
    const grabDy = e.clientY - box.top - (which === "start" ? r.y : r.y + r.height);
    const move = (ev: PointerEvent) => {
      const b = ref.current!.getBoundingClientRect();
      onDrag(which, { x: ev.clientX - b.left - grabDx, y: ev.clientY - b.top - grabDy + (which === "start" ? r.height / 2 : -r.height / 2) });
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      setDragging(null);
      onDragEnd?.(which);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  return (
    <div ref={ref} className={cx("lk-handles", className)} style={{ ["--lk-handle" as string]: color }} aria-hidden="true">
      {start && (
        <span className="lk-handle" data-which="start" data-dragging={dragging === "start" || undefined} style={{ left: start.x, top: start.y, height: start.height }} onPointerDown={begin("start")}>
          <span className="lk-handle__knob" />
        </span>
      )}
      {end && (
        <span className="lk-handle" data-which="end" data-dragging={dragging === "end" || undefined} style={{ left: end.x + end.width, top: end.y, height: end.height }} onPointerDown={begin("end")}>
          <span className="lk-handle__knob" />
        </span>
      )}
    </div>
  );
}

export interface EditMenuItem {
  id: string;
  label: string;
  disabled?: boolean;
  onSelect: () => void;
}

export interface EditMenuProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Selection bounds in the overlay's space. */
  rect: Rect | null;
  /** Actions (Cut, Copy, Paste…), paged when they don't fit. */
  items: EditMenuItem[];
  /** Width of the overlay (to keep the menu on screen). */
  bounds?: { width: number };
  /** Extra class on the root element. */
  className?: string;
}

/**
 * iOS-style edit menu (Cut · Copy · Paste · Format ▸). Sits above the selection,
 * flips below when there's no room, pages with arrows when items don't fit.
 * Never takes focus from the text.
 */
export function EditMenu({ open, rect, items, bounds, className }: EditMenuProps) {
  const reduced = useReducedMotion();
  const [page, setPage] = useState(0);
  const [shift, setShift] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const perPage = 4;
  const pages = Math.max(1, Math.ceil(items.length / perPage));
  useEffect(() => setPage(0), [items.length, open]);
  // Keep the whole menu inside the overlay: measure, then nudge sideways.
  useIso(() => {
    const el = menuRef.current;
    if (!el || !rect) return;
    const w = el.offsetWidth;
    const max = bounds?.width ?? Infinity;
    const center = rect.x + rect.width / 2;
    const left = center - w / 2;
    const fix = left < 8 ? 8 - left : left + w > max - 8 ? max - 8 - (left + w) : 0;
    setShift((s) => (Math.abs(s - fix) > 0.5 ? fix : s));
  });
  if (!open || !rect) return null;
  const shown = items.slice(page * perPage, page * perPage + perPage);
  const below = rect.y < 52;
  const left = rect.x + rect.width / 2 + shift;
  return (
    <div
      ref={menuRef}
      role="toolbar"
      aria-label="Edit"
      className={cx("lk-editmenu", className)}
      data-below={below || undefined}
      style={{ left, top: below ? rect.y + rect.height + 12 : rect.y - 12 }}
      onPointerDown={(e) => e.preventDefault()}
    >
      <motion.div
        className="lk-editmenu__inner"
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 600, damping: 34 }}
      >
        {page > 0 && (
          <button type="button" className="lk-editmenu__btn lk-editmenu__nav" aria-label="Previous actions" onClick={() => setPage(page - 1)}>‹</button>
        )}
        {shown.map((it) => (
          <button key={it.id} type="button" className="lk-editmenu__btn" disabled={it.disabled} onClick={it.onSelect}>
            {it.label}
          </button>
        ))}
        {page < pages - 1 && (
          <button type="button" className="lk-editmenu__btn lk-editmenu__nav" aria-label="More actions" onClick={() => setPage(page + 1)}>›</button>
        )}
      </motion.div>
    </div>
  );
}
