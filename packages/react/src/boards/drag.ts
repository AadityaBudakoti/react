import { useCallback, useEffect, useRef, useState } from "react";
import { haptic, prefersReducedMotion } from "@aadi-ui/core";

export type Order = Record<string, string[]>;
export interface Spot { col: string; index: number }

export const find = (o: Order, id: string): Spot | null => {
  for (const col of Object.keys(o)) {
    const index = o[col]!.indexOf(id);
    if (index >= 0) return { col, index };
  }
  return null;
};
export const place = (o: Order, id: string, to: Spot): Order => {
  const next: Order = {};
  for (const c of Object.keys(o)) next[c] = o[c]!.filter((x) => x !== id);
  const l = next[to.col]!;
  l.splice(Math.max(0, Math.min(l.length, to.index)), 0, id);
  return next;
};

/**
 * Drag-to-reorder across one or more columns, shared by SortableList and KanbanBoard.
 * A clone follows the pointer while the real item marks its landing slot; the order only
 * reaches the caller on drop. Lists mark columns with data-lk-col and items with data-lk-id.
 */
export function useBoardDrag({ order, onDrop, canDrop, announce, label }: {
  order: Order;
  onDrop: (id: string, from: Spot, to: Spot, next: Order) => void;
  canDrop: (id: string, col: string) => boolean;
  announce: (text: string) => void;
  label: (id: string) => string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [work, setWork] = useState<Order | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [keyId, setKeyId] = useState<string | null>(null);
  const live = useRef<Order>(order);
  live.current = work ?? order;
  const base = useRef(order);
  base.current = order;
  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopRef.current?.(), []);

  const finish = useCallback((id: string) => {
    const from = find(base.current, id);
    const to = find(live.current, id);
    const next = live.current;
    setWork(null);
    if (from && to && (from.col !== to.col || from.index !== to.index)) onDrop(id, from, to, next);
  }, [onDrop]);

  const onPointerDown = useCallback((e: React.PointerEvent, id: string) => {
    if (e.button !== 0 || stopRef.current) return;
    // Buttons, links and fields inside a card keep working.
    const t = e.target as HTMLElement;
    const grip = t.closest("[data-lk-grip]");
    if (!grip && t.closest("button,a,input,textarea,select,[contenteditable]")) return;
    const touch = e.pointerType === "touch";
    if (touch && !grip) return; // on touch, drag from the grip so lists still scroll
    const board = root.current!;
    const el = (e.currentTarget as HTMLElement).closest<HTMLElement>("[data-lk-id]")!;
    const start = { x: e.clientX, y: e.clientY };
    let ghost: HTMLElement | null = null;
    let off = { x: 0, y: 0 };
    let at = start;
    let raf = 0;
    if (!touch) e.preventDefault();

    const begin = () => {
      const r = el.getBoundingClientRect();
      off = { x: start.x - r.left, y: start.y - r.top };
      ghost = el.cloneNode(true) as HTMLElement;
      ghost.removeAttribute("data-lk-id");
      ghost.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      ghost.setAttribute("aria-hidden", "true");
      ghost.className += " lk-dragghost";
      ghost.style.cssText = `width:${r.width}px;height:${r.height}px`;
      board.append(ghost);
      setDragId(id);
      setWork(base.current);
      haptic("medium");
      raf = requestAnimationFrame(scroll);
    };
    const draw = () => {
      const b = board.getBoundingClientRect();
      ghost!.style.transform = `translate(${at.x - off.x - b.left}px, ${at.y - off.y - b.top}px) rotate(1.2deg)`;
    };
    const target = () => {
      const cols = Array.from(board.querySelectorAll<HTMLElement>("[data-lk-col]"));
      const col = cols.find((c) => { const r = c.getBoundingClientRect(); return at.x >= r.left && at.x <= r.right; });
      if (!col || !canDrop(id, col.dataset.lkCol!)) return;
      const items = Array.from(col.querySelectorAll<HTMLElement>("[data-lk-id]")).filter((n) => n.dataset.lkId !== id);
      const mid = at.y - off.y + ghost!.offsetHeight / 2;
      let index = items.findIndex((n) => { const r = n.getBoundingClientRect(); return mid < r.top + r.height / 2; });
      if (index < 0) index = items.length;
      const to = { col: col.dataset.lkCol!, index };
      const cur = find(live.current, id);
      if (cur && cur.col === to.col && cur.index === to.index) return;
      haptic("selection");
      live.current = place(live.current, id, to);
      setWork(live.current);
    };
    // Scrolls whatever is under the pointer when it nears an edge.
    const scroll = () => {
      for (const s of [board.querySelector<HTMLElement>("[data-lk-scroll]"), ...Array.from(board.querySelectorAll<HTMLElement>("[data-lk-col]"))]) {
        if (!s) continue;
        const r = s.getBoundingClientRect();
        if (at.x < r.left - 20 || at.x > r.right + 20) continue;
        const pull = (d: number) => (d < 44 ? (44 - d) / 5 : 0);
        s.scrollLeft += pull(r.right - at.x) - pull(at.x - r.left);
        s.scrollTop += pull(r.bottom - at.y) - pull(at.y - r.top);
      }
      target();
      raf = requestAnimationFrame(scroll);
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      at = { x: ev.clientX, y: ev.clientY };
      if (!ghost) {
        if (Math.hypot(at.x - start.x, at.y - start.y) < 5) return;
        begin();
      }
      draw();
    };
    const done = (drop: boolean) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", esc, true);
      cancelAnimationFrame(raf);
      stopRef.current = null;
      if (!ghost) return;
      const g = ghost;
      if (!drop) { live.current = base.current; setWork(null); }
      requestAnimationFrame(() => {
        const slot = board.querySelector<HTMLElement>(`[data-lk-id="${CSS.escape(id)}"]`)?.getBoundingClientRect();
        const b = board.getBoundingClientRect();
        const end = () => { g.remove(); setDragId(null); };
        if (!slot || prefersReducedMotion()) return end();
        g.style.transition = "transform 200ms cubic-bezier(.3,.9,.3,1)";
        g.style.transform = `translate(${slot.left - b.left}px, ${slot.top - b.top}px)`;
        window.setTimeout(end, 200);
      });
      if (drop) finish(id);
    };
    const up = (ev: PointerEvent) => ev.pointerId === e.pointerId && done(true);
    const cancel = (ev: PointerEvent) => ev.pointerId === e.pointerId && done(false);
    const esc = (ev: globalThis.KeyboardEvent) => { if (ev.key === "Escape") { ev.stopPropagation(); done(false); } };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", esc, true);
    stopRef.current = () => done(false);
  }, [canDrop, finish]);

  /** Keyboard: Space or Enter lifts, arrows move, Space or Enter drops, Escape puts it back. */
  const onKeyDown = useCallback((e: React.KeyboardEvent, id: string, titles?: (col: string) => string) => {
    const lifted = keyId === id;
    const spot = find(live.current, id);
    if (!spot) return;
    const cols = Object.keys(live.current);
    const say = (s: Spot) => `${label(id)}, ${titles ? `${titles(s.col)}, ` : ""}position ${s.index + 1} of ${live.current[s.col]!.length}`;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (lifted) { setKeyId(null); finish(id); announce(`Dropped. ${say(spot)}`); haptic("success"); }
      else { setKeyId(id); setWork(live.current); announce(`Picked up ${say(spot)}. Use the arrow keys to move, Space to drop, Escape to cancel.`); haptic("light"); }
      return;
    }
    if (!lifted) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setKeyId(null);
      setWork(null);
      announce(`Cancelled. ${label(id)} is back where it was.`);
      return;
    }
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const dx = e.key === "ArrowLeft" ? (rtl ? 1 : -1) : e.key === "ArrowRight" ? (rtl ? -1 : 1) : 0;
    const dy = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    let to: Spot = { col: spot.col, index: spot.index + dy };
    if (dx) {
      let c = cols.indexOf(spot.col) + dx;
      while (cols[c] && !canDrop(id, cols[c]!)) c += dx;
      if (!cols[c]) return;
      to = { col: cols[c]!, index: Math.min(spot.index, live.current[cols[c]!]!.length) };
    } else if (to.index < 0 || to.index >= live.current[spot.col]!.length) return;
    live.current = place(live.current, id, to);
    setWork(live.current);
    announce(say(to));
    // The item may have moved to another list: put focus back on it.
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-lk-id="${CSS.escape(id)}"] [data-lk-grip], [data-lk-id="${CSS.escape(id)}"][tabindex]`)?.focus());
  }, [keyId, canDrop, finish, announce, label]);

  const dropKey = useCallback((id: string) => {
    // Leaving a lifted item drops it where it is, unless focus is only following it to a new list.
    window.setTimeout(() => {
      const el = document.activeElement?.closest?.<HTMLElement>("[data-lk-id]");
      if (el?.dataset.lkId === id) return;
      setKeyId((k) => { if (k === id) finish(id); return k === id ? null : k; });
    }, 60);
  }, [finish]);

  return { root, order: work ?? order, dragId, keyId, onPointerDown, onKeyDown, dropKey };
}
