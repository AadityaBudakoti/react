import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Reorder, useDragControls } from "motion/react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { Artwork } from "./artwork";
import { formatTime, isKnownDuration } from "./format";
import { MediaIcon } from "./icons";
import type { QueueEntry, Track } from "./playlist";
import { trackSpoken } from "./Tracks";

/** Props for `Queue`. */
export interface QueueProps {
  /** Up Next, in play order (usually `playlist.upNext`). */
  items: QueueEntry[];
  /** Where the queue comes from ("Low Tide Lanterns"). */
  playingFrom?: string;
  /** Already played, most recent last (usually `playlist.state.history`). Omit to hide History. */
  history?: QueueEntry[];
  /** Move an entry to a new position within `items` (0-based). */
  onMove?: (key: string, toIndex: number) => void;
  /** Remove an entry (swipe, or the remove button). */
  onRemove?: (key: string) => void;
  /** Clear Up Next. */
  onClear?: () => void;
  /** Play an Up Next entry now. */
  onSelect?: (key: string) => void;
  /** Play a history entry again. */
  onReplay?: (key: string) => void;
  /** Level of the "Up Next" heading. Default 3 (inside a player); use 2 on a page of its own. */
  headingLevel?: 2 | 3 | 4;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Up Next: drag the handle to reorder (or focus it and press ↑/↓), swipe a row sideways or use
 * its remove button to take it out, Clear empties the list. "Playing from" on top, History
 * below. Moves and removals are announced.
 */
export function Queue({ items, playingFrom, history, onMove, onRemove, onClear, onSelect, onReplay, headingLevel = 3, className }: QueueProps) {
  const H = `h${headingLevel}` as "h3";
  const headId = useId();
  const [msg, setMsg] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null); // local order while dragging
  const listRef = useRef<HTMLUListElement>(null);
  const hintId = useId();
  const keys = order ?? items.map((e) => e.key);
  const byKey = new Map(items.map((e) => [e.key, e]));
  const shown = keys.map((k) => byKey.get(k)).filter((e): e is QueueEntry => !!e);

  const say = (s: string) => setMsg((p) => (p === s ? `${s} ` : s));

  const move = (key: string, to: number, viaKeys?: boolean) => {
    const from = items.findIndex((e) => e.key === key);
    if (from < 0 || to < 0 || to >= items.length || to === from) return;
    onMove?.(key, to);
    const t = items[from]!.track;
    say(`${t.title} moved to position ${to + 1} of ${items.length}.`);
    if (viaKeys) requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-key="${key}"] .lkm-q__grip`)?.focus());
  };
  const remove = (key: string) => {
    const i = items.findIndex((e) => e.key === key);
    const e = items[i];
    if (!e) return;
    onRemove?.(key);
    say(`Removed ${e.track.title} from the queue.`);
    // Keep focus in the list: the next row's remove button, else the previous one, else Clear.
    requestAnimationFrame(() => {
      const rows = listRef.current?.querySelectorAll<HTMLElement>(".lkm-q__remove");
      const target = rows?.[Math.min(i, (rows?.length ?? 1) - 1)];
      (target ?? listRef.current?.closest(".lkm-q")?.querySelector<HTMLElement>(".lkm-q__clear"))?.focus();
    });
  };

  return (
    <section className={cx("lkm-q", className)} aria-labelledby={headId}>
      {playingFrom && (
        <p className="lkm-q__from">
          <span>Playing from</span> <strong>{playingFrom}</strong>
        </p>
      )}
      <div className="lkm-q__head">
        <H id={headId} className="lkm-q__h">Up Next</H>
        {onClear && items.length > 0 && (
          <button
            type="button"
            className="lkm-q__clear"
            onClick={() => {
              onClear();
              say("Up Next cleared.");
            }}
          >
            Clear
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="lkm-q__empty">Nothing up next. Add songs with “Play Next” or “Add to Queue”.</p>
      ) : (
        <Reorder.Group
          ref={listRef}
          as="ul"
          axis="y"
          values={keys}
          onReorder={(next: string[]) => setOrder(next)}
          className="lkm-q__list"
          aria-label="Up Next"
        >
          {shown.map((e, i) => (
            <QueueRow
              key={e.key}
              entry={e}
              index={i}
              count={shown.length}
              hintId={hintId}
              onSelect={onSelect}
              onRemove={onRemove ? remove : undefined}
              onKeyMove={onMove ? (to) => move(e.key, to, true) : undefined}
              onDragEnd={() => {
                if (order) {
                  const to = order.indexOf(e.key);
                  setOrder(null);
                  move(e.key, to);
                }
              }}
            />
          ))}
        </Reorder.Group>
      )}
      {history && history.length > 0 && (
        <div className="lkm-q__hist">
          <button type="button" className="lkm-q__histbtn" aria-expanded={showHistory} onClick={() => setShowHistory((s) => !s)}>
            <MediaIcon name="clock" size={18} />
            History <span className="lkm-q__n">{history.length}</span>
            <MediaIcon name="chevronDown" size={18} className="lkm-q__chev" />
          </button>
          {showHistory && (
            <ul className="lkm-q__list" aria-label="History">
              {[...history].reverse().map((e) => (
                <li key={e.key} className="lkm-q__row" data-history="">
                  <button type="button" className="lkm-q__main" onClick={() => onReplay?.(e.key)}>
                    <span className="lk-sr-only">{`${trackSpoken(e.track)}. Play again`}</span>
                    <Artwork src={e.track.artwork} size={40} radius="xs" />
                    <QText t={e.track} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <span id={hintId} hidden>
        Use the up and down arrow keys to move.
      </span>
      <p className="lk-sr-only" aria-live="polite" aria-atomic="true">
        {msg}
      </p>
    </section>
  );
}

function QText({ t }: { t: Track }) {
  return (
    <span className="lkm-q__text" aria-hidden="true">
      <span className="lkm-q__title"><span className="lkm-q__t">{t.title}</span>{t.explicit && <span className="lkm-e">E</span>}</span>
      <span className="lkm-q__artist">{t.artist}</span>
    </span>
  );
}

interface QueueRowProps {
  entry: QueueEntry;
  index: number;
  count: number;
  hintId: string;
  onSelect?: (key: string) => void;
  onRemove?: (key: string) => void;
  onKeyMove?: (to: number) => void;
  onDragEnd: () => void;
}

function QueueRow({ entry, index, count, hintId, onSelect, onRemove, onKeyMove, onDragEnd }: QueueRowProps) {
  const controls = useDragControls();
  const reduced = useReducedMotion();
  const rowRef = useRef<HTMLLIElement>(null);
  const swipe = useRef<{ id: number; x: number; y: number; dx: number; on: boolean } | null>(null);
  const t = entry.track;

  const onGripKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!onKeyMove) return;
    if (e.key === "ArrowUp" && index > 0) {
      e.preventDefault();
      onKeyMove(index - 1);
    } else if (e.key === "ArrowDown" && index < count - 1) {
      e.preventDefault();
      onKeyMove(index + 1);
    }
  };

  // Horizontal swipe on the row removes it (past 40% of the width).
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!onRemove || e.button !== 0 || (e.target as HTMLElement).closest(".lkm-q__grip, .lkm-q__remove")) return;
    swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, on: false };
  };
  const moveP = (e: PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        swipe.current = null;
        return;
      }
      if (Math.abs(dx) < 10) return;
      s.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    s.dx = dx;
    rowRef.current?.style.setProperty("--lkm-dx", `${dx}px`);
    rowRef.current?.setAttribute("data-swiping", "");
    rowRef.current?.setAttribute("data-dragging", "");
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || !s.on) return;
    const w = rowRef.current?.offsetWidth ?? 300;
    const row = rowRef.current;
    row?.removeAttribute("data-dragging");
    if (Math.abs(s.dx) > w * 0.4) {
      row?.style.setProperty("--lkm-dx", `${Math.sign(s.dx) * w}px`);
      setTimeout(() => onRemove?.(entry.key), reduced ? 0 : 160);
    } else {
      row?.style.setProperty("--lkm-dx", "0px");
      setTimeout(() => row?.removeAttribute("data-swiping"), 240);
    }
    // A swipe is not a tap.
    const stop = (ev: Event) => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    window.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 50);
  };

  return (
    <Reorder.Item
      ref={rowRef}
      as="li"
      value={entry.key}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragEnd}
      className="lkm-q__row"
      data-key={entry.key}
      data-queued={entry.queued || undefined}
      style={{ "--lkm-dx": "0px" } as CSSProperties}
      transition={reduced ? { duration: 0 } : undefined}
    >
      <div className="lkm-q__slide" onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up}>
        <button type="button" className="lkm-q__main" onClick={() => onSelect?.(entry.key)}>
          <span className="lk-sr-only">{`${trackSpoken(t)}${entry.queued ? ", added by you" : ""}. Play now`}</span>
          <Artwork src={t.artwork} size={40} radius="xs" />
          <QText t={t} />
          <span className="lkm-q__dur" aria-hidden="true">{isKnownDuration(t.duration) ? formatTime(t.duration) : ""}</span>
        </button>
        {onRemove && (
          <button type="button" className="lkm-iconbtn lkm-q__remove" aria-label={`Remove ${t.title}`} onClick={() => onRemove(entry.key)}>
            <MediaIcon name="remove" size={20} />
          </button>
        )}
        {onKeyMove && (
          <button
            type="button"
            className="lkm-iconbtn lkm-q__grip"
            aria-label={`Reorder ${t.title}, position ${index + 1} of ${count}`}
            aria-describedby={hintId}
            onPointerDown={(e) => {
              e.preventDefault();
              controls.start(e);
            }}
            onKeyDown={onGripKey}
            style={{ touchAction: "none" }}
          >
            <MediaIcon name="grip" size={20} />
          </button>
        )}
      </div>
      <span className="lkm-q__under" aria-hidden="true">Remove</span>
    </Reorder.Item>
  );
}
