import { useCallback, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { springs, type Tone } from "@aadi-ui/core";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import { find, useBoardDrag, type Order } from "./drag";
import "./boards.css";

const Grip = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="7.5" cy="5" r="1.4" /><circle cx="12.5" cy="5" r="1.4" /><circle cx="7.5" cy="10" r="1.4" /><circle cx="12.5" cy="10" r="1.4" /><circle cx="7.5" cy="15" r="1.4" /><circle cx="12.5" cy="15" r="1.4" /></svg>
);

export interface SortableListProps<T> {
  /** The items, in order. */
  items: T[];
  /** Called with the new order after a drop. */
  onItemsChange: (items: T[]) => void;
  /** Stable id of an item. */
  getId: (item: T) => string;
  /** Name of an item, for the grip and announcements. */
  getLabel: (item: T) => string;
  /** Content of a row. */
  renderItem: (item: T, index: number) => ReactNode;
  /** Accessible name of the list. */
  "aria-label": string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** List you reorder by dragging the grip, or with Space and the arrow keys. */
export function SortableList<T>({ items, onItemsChange, getId, getLabel, renderItem, disabled, className, style, ...rest }: SortableListProps<T>) {
  const [msg, setMsg] = useState("");
  const reduced = useReducedMotion();
  const byId = useMemo(() => new Map(items.map((i) => [getId(i), i])), [items, getId]);
  const order: Order = useMemo(() => ({ list: items.map(getId) }), [items, getId]);
  const label = useCallback((id: string) => (byId.has(id) ? getLabel(byId.get(id)!) : ""), [byId, getLabel]);
  const d = useBoardDrag({
    order,
    label,
    announce: setMsg,
    canDrop: useCallback(() => true, []),
    onDrop: useCallback((_id: string, _f: unknown, _t: unknown, next: Order) => onItemsChange(next.list!.map((id) => byId.get(id)!)), [byId, onItemsChange]),
  });
  return (
    <div ref={d.root} className={cx("lk-sort", className)} style={style}>
      <ul className="lk-sort__list" data-lk-col="list" {...rest}>
        {d.order.list!.map((id, i) => {
          const item = byId.get(id);
          if (item === undefined) return null;
          return (
            <motion.li key={id} layout={reduced ? false : "position"} transition={{ type: "spring", ...springs.glide }} className="lk-sort__row" data-lk-id={id} data-slot={d.dragId === id || undefined} data-lifted={d.keyId === id || undefined} onPointerDown={disabled ? undefined : (e) => d.onPointerDown(e, id)}>
              <button type="button" className="lk-sort__grip lk-focusable" data-lk-grip disabled={disabled} aria-label={`Reorder ${label(id)}`} aria-pressed={d.keyId === id} onKeyDown={(e) => d.onKeyDown(e, id)} onBlur={() => d.keyId === id && d.dropKey(id)}><Grip /></button>
              <div className="lk-sort__body">{renderItem(item, i)}</div>
            </motion.li>
          );
        })}
      </ul>
      <span className="lk-sr-only" role="status" aria-live="assertive">{msg}</span>
    </div>
  );
}

export interface KanbanColumn {
  id: string;
  title: string;
  /** Colour of the dot by the title. */
  tone?: Tone;
  /** Most cards it should hold: the count turns red beyond it. */
  limit?: number;
  /** Refuse drops here. */
  locked?: boolean;
}

export interface KanbanBoardProps<T> {
  /** Columns, in order. */
  columns: KanbanColumn[];
  /** Cards per column id. */
  value: Record<string, T[]>;
  /** Called after a drop with the new board and what moved. */
  onValueChange: (value: Record<string, T[]>, move: { id: string; from: string; to: string; index: number }) => void;
  /** Stable id of a card. */
  getId: (card: T) => string;
  /** Name of a card, for announcements. */
  getLabel: (card: T) => string;
  /** Content of a card. */
  renderCard: (card: T, column: KanbanColumn) => ReactNode;
  /** Adds an "Add card" button to each column. */
  onAdd?: (columnId: string) => void;
  /** Text of that button. Default "Add card". */
  addLabel?: string;
  /** Shown in an empty column. Default "No cards". */
  emptyLabel?: string;
  /** Accessible name of the board. */
  "aria-label": string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Kanban board: drag cards between columns, or lift with Space and move with the arrow keys. */
export function KanbanBoard<T>({ columns, value, onValueChange, getId, getLabel, renderCard, onAdd, addLabel = "Add card", emptyLabel = "No cards", disabled, className, style, ...rest }: KanbanBoardProps<T>) {
  const [msg, setMsg] = useState("");
  const reduced = useReducedMotion();
  const byId = useMemo(() => new Map(columns.flatMap((c) => (value[c.id] ?? []).map((t) => [getId(t), t] as const))), [columns, value, getId]);
  const order: Order = useMemo(() => Object.fromEntries(columns.map((c) => [c.id, (value[c.id] ?? []).map(getId)])), [columns, value, getId]);
  const label = useCallback((id: string) => (byId.has(id) ? getLabel(byId.get(id)!) : ""), [byId, getLabel]);
  const title = useCallback((id: string) => columns.find((c) => c.id === id)?.title ?? id, [columns]);
  const d = useBoardDrag({
    order,
    label,
    announce: setMsg,
    canDrop: useCallback((id: string, col: string) => !columns.find((c) => c.id === col)?.locked || find(order, id)?.col === col, [columns, order]),
    onDrop: useCallback((id: string, from: { col: string }, to: { col: string; index: number }, next: Order) => {
      onValueChange(Object.fromEntries(Object.entries(next).map(([c, ids]) => [c, ids.map((i) => byId.get(i)!)])), { id, from: from.col, to: to.col, index: to.index });
    }, [byId, onValueChange]),
  });
  return (
    <div ref={d.root} className={cx("lk-kanban", className)} role="group" style={style} {...rest}>
      <div className="lk-kanban__scroll" data-lk-scroll>
        {columns.map((c) => {
          const ids = d.order[c.id] ?? [];
          const over = c.limit !== undefined && ids.length > c.limit;
          return (
            <section key={c.id} className="lk-kanban__col" aria-label={`${c.title}, ${ids.length} ${ids.length === 1 ? "card" : "cards"}`}>
              <header className="lk-kanban__head">
                {c.tone && <span className="lk-kanban__dot" data-tone={c.tone} aria-hidden="true" />}
                <h3>{c.title}</h3>
                <span className="lk-kanban__count" data-over={over || undefined}>{ids.length}{c.limit !== undefined && ` / ${c.limit}`}{over && <span className="lk-sr-only"> over the limit</span>}</span>
              </header>
              <ul className="lk-kanban__list" data-lk-col={c.id}>
                {ids.map((id) => {
                  const card = byId.get(id);
                  if (card === undefined) return null;
                  return (
                    <motion.li key={id} layout={reduced ? false : "position"} transition={{ type: "spring", ...springs.glide }} className="lk-kanban__card" data-lk-id={id} data-slot={d.dragId === id || undefined} data-lifted={d.keyId === id || undefined} data-static={disabled || undefined} onPointerDown={disabled ? undefined : (e) => d.onPointerDown(e, id)}>
                      {renderCard(card, c)}
                      {!disabled && <button type="button" className="lk-kanban__grip lk-focusable" data-lk-grip aria-label={`Move ${label(id)}`} aria-pressed={d.keyId === id} onKeyDown={(e) => d.onKeyDown(e, id, title)} onBlur={() => d.keyId === id && d.dropKey(id)}><Grip /></button>}
                    </motion.li>
                  );
                })}
                {!ids.length && <li className="lk-kanban__empty">{emptyLabel}</li>}
              </ul>
              {onAdd && <button type="button" className="lk-kanban__add lk-focusable" onClick={() => onAdd(c.id)} aria-label={`${addLabel} to ${c.title}`}><span aria-hidden="true">+</span> {addLabel}</button>}
            </section>
          );
        })}
      </div>
      <span className="lk-sr-only" role="status" aria-live="assertive">{msg}</span>
    </div>
  );
}
