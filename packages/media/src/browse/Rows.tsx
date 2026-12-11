/**
 * Rows: a titled horizontal shelf with snap scrolling, hover arrows, one Tab stop (roving focus,
 * ↑/↓ to the neighbouring rows), lazy art, skeletons and a hover / focus preview card. Variants:
 * ContentRow (poster, landscape, square), Top10Row, ContinueWatchingRow and ComingSoonRow.
 */
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { springs } from "@aadi-ui/core";
import { DropdownMenu, cx, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { MaturityBadge, MyListButton, QualityBadges, RemindMeButton, RoundAction } from "./TitleBits";
import { Announcer, lengthText, longDate, placeholderColor, runtimeSpoken, shortDate, titleSpoken, useAnnouncer, useRove, type BrowseTitle } from "./shared";

/* ================================================================== art */

/** Card shapes. */
export type CardVariant = "poster" | "landscape" | "square";

/** Props for `CardArt`. */
export interface CardArtProps {
  /** The title (its art and accent are used; the title text is the fallback). */
  title: BrowseTitle;
  /** Shape: poster 2:3, landscape 16:9, square 1:1. */
  variant?: CardVariant;
  /** Load eagerly (first cards of the first row). Default lazy. */
  eager?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** For cards that print the title under the art: prefer the backdrop (no title set in it). */
export const plainArt = (t: BrowseTitle): BrowseTitle => (t.backdrop ? { ...t, still: t.backdrop } : t);

const artFor = (t: BrowseTitle, v: CardVariant) => (v === "poster" ? t.poster : v === "square" ? t.square ?? t.poster : t.still ?? t.backdrop);

/**
 * Fixed-ratio artwork with a placeholder colour while loading (no layout shift), lazy loading,
 * a fade-in, and the title set in type when the art is missing or broken. Decorative: the card names it.
 */
export function CardArt({ title, variant = "poster", eager, className }: CardArtProps) {
  const src = artFor(title, variant);
  // State is keyed by src, so a new src starts as "loading" without an effect (an effect would
  // undo the "ok" that the ref callback sets for images that are already decoded).
  const [st, setSt] = useState<{ src?: string; s: "loading" | "ok" | "broken" }>({ src, s: "loading" });
  const state = st.src === src ? st.s : "loading";
  const setState = (s: "ok" | "broken") => setSt({ src, s });
  const ref = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth) setSt({ src: img.getAttribute("src") ?? undefined, s: "ok" });
    },
    [],
  );
  return (
    <span className={cx("lkm-cart", className)} data-variant={variant} data-state={src ? state : "broken"} style={{ "--lkm-ph": title.accent ?? placeholderColor(title.id) } as CSSProperties}>
      {src && state !== "broken" && <img ref={ref} src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} onLoad={() => setState("ok")} onError={() => setState("broken")} />}
      {(!src || state === "broken") && (
        <span className="lkm-cart__fb" aria-hidden="true">
          <span>{title.title}</span>
        </span>
      )}
    </span>
  );
}

/* ================================================================== preview card */

interface PreviewState {
  index: number;
  via: "hover" | "focus";
  x: number;
  y: number;
  w: number;
  h: number;
  rootW: number;
}

function PreviewCard({ t, st, myList, onPlay, onInfo, onMyList, onEnter, onLeave }: { t: BrowseTitle; st: PreviewState; myList?: boolean; onPlay?: () => void; onInfo: () => void; onMyList?: (on: boolean) => void; onEnter: () => void; onLeave: () => void }) {
  const reduced = useReducedMotion();
  const pw = Math.min(st.rootW - 8, Math.max(st.w * 1.5, 300));
  const artH = (pw * 9) / 16;
  let left = st.x + st.w / 2 - pw / 2;
  left = Math.max(4, Math.min(st.rootW - pw - 4, left));
  const top = st.y + st.h / 2 - artH / 2 - 8;
  const ox = st.x + st.w / 2 - left;
  const calm = reduced || st.via === "focus";
  const meta = lengthText(t);
  return (
    <motion.div
      className="lkm-pv"
      data-via={st.via}
      aria-hidden="true"
      style={{ left, top, width: pw, transformOrigin: `${ox}px ${artH / 2}px` }}
      initial={calm ? { opacity: 0 } : { opacity: 0, scale: st.w / pw }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduced ? { duration: 0 } : calm ? { duration: 0.18 } : { type: "spring", ...springs.surface }}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
    >
      <button type="button" className="lkm-pv__art" tabIndex={-1} onClick={onInfo}>
        <CardArt title={t} variant="landscape" eager />
      </button>
      <div className="lkm-pv__body">
        <div className="lkm-pv__acts">
          {onPlay && <RoundAction icon="play" label={`Play ${t.title}`} kind="primary" tabIndex={-1} onClick={onPlay} />}
          {onMyList && <MyListButton pressed={!!myList} onPressedChange={onMyList} titleName={t.title} size="sm" tabIndex={-1} announce={false} />}
          <span className="lkm-pv__sp" />
          <RoundAction icon="chevronDown" label={`More info about ${t.title}`} tabIndex={-1} onClick={onInfo} />
        </div>
        <p className="lkm-pv__title">{t.title}</p>
        <p className="lkm-pv__meta">
          {t.maturity && <MaturityBadge rating={t.maturity} size="sm" />}
          {meta && <span>{meta}</span>}
          {t.badges?.length ? <QualityBadges badges={t.badges.slice(0, 2)} size="sm" /> : null}
        </p>
        {(t.moods ?? t.genres)?.length ? <p className="lkm-pv__moods">{(t.moods ?? t.genres)!.slice(0, 3).join(" · ")}</p> : null}
      </div>
    </motion.div>
  );
}

/* ================================================================== RowFrame (shared shell) */

interface FrameProps {
  title: string;
  headingLevel?: 2 | 3;
  keys: string[];
  roveKeys?: string[];
  variant: CardVariant | "top10";
  loading?: boolean;
  skeletonCount?: number;
  onSeeAll?: () => void;
  seeAllLabel?: string;
  emptyText?: ReactNode;
  description?: string;
  className?: string;
  renderItem: (i: number, tabIndex: (k: string) => number) => ReactNode;
  preview?: (i: number, st: PreviewState, keep: () => void, close: () => void) => ReactNode;
  previewDelay?: number;
  announce?: string;
  onKeyDownItem?: (e: KeyboardEvent<HTMLElement>) => void;
}

function RowFrame({ title, headingLevel = 2, keys, roveKeys, variant, loading, skeletonCount = 8, onSeeAll, seeAllLabel = "See all", emptyText = "Nothing here yet.", description, className, renderItem, preview, previewDelay = 600, announce = "", onKeyDownItem }: FrameProps) {
  const rootRef = useRef<HTMLElement>(null);
  const scRef = useRef<HTMLDivElement>(null);
  const rove = useRove<HTMLUListElement>(roveKeys ?? keys);
  const reduced = useReducedMotion();
  const hid = useId();
  const H = (headingLevel === 3 ? "h3" : "h2") as "h2";
  const [pv, setPv] = useState<PreviewState | null>(null);
  const timer = useRef(0);
  const leaveTimer = useRef(0);

  /* arrows: written as data attributes, so scrolling never re-renders the row */
  useEffect(() => {
    const sc = scRef.current;
    const root = rootRef.current;
    if (!sc || !root) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const sl = Math.abs(sc.scrollLeft);
      root.toggleAttribute("data-can-prev", sl > 2);
      root.toggleAttribute("data-can-next", sl + sc.clientWidth < sc.scrollWidth - 2);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
      window.clearTimeout(timer.current);
      setPv((p) => (p ? null : p));
    };
    read();
    sc.addEventListener("scroll", on, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(on) : null;
    ro?.observe(sc);
    return () => {
      sc.removeEventListener("scroll", on);
      ro?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [keys.length, loading]);
  useEffect(() => () => {
    window.clearTimeout(timer.current);
    window.clearTimeout(leaveTimer.current);
  }, []);

  const page = (dir: 1 | -1) => {
    const sc = scRef.current;
    if (!sc) return;
    const rtl = getComputedStyle(sc).direction === "rtl";
    const first = sc.querySelector<HTMLElement>(".lkm-shelf__item");
    const step = first ? first.offsetWidth : 200;
    const amount = Math.max(step, Math.floor((sc.clientWidth - step * 0.5) / step) * step);
    sc.scrollBy({ left: amount * dir * (rtl ? -1 : 1), behavior: reduced ? "auto" : "smooth" });
  };

  const measure = (el: HTMLElement, i: number, via: PreviewState["via"]) => {
    const root = rootRef.current;
    if (!root) return;
    const r = el.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    setPv({ index: i, via, x: r.left - rr.left, y: r.top - rr.top, w: r.width, h: r.height, rootW: rr.width });
  };
  const fine = () => typeof matchMedia !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches;
  const schedule = (el: HTMLElement, i: number, via: PreviewState["via"]) => {
    if (!preview) return;
    window.clearTimeout(timer.current);
    window.clearTimeout(leaveTimer.current);
    timer.current = window.setTimeout(() => measure(el, i, via), previewDelay);
  };
  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    window.clearTimeout(leaveTimer.current);
    setPv(null);
  }, []);
  const closeSoon = () => {
    window.clearTimeout(timer.current);
    leaveTimer.current = window.setTimeout(() => setPv((p) => (p?.via === "hover" ? null : p)), 90);
  };
  const keep = () => window.clearTimeout(leaveTimer.current);

  const itemIndex = (target: EventTarget) => {
    const li = (target as HTMLElement).closest?.<HTMLElement>(".lkm-shelf__item");
    return li ? Number(li.dataset.i) : -1;
  };

  const n = loading ? skeletonCount : keys.length;
  return (
    <section ref={rootRef} className={cx("lkm-shelf", className)} data-variant={variant} data-pv={pv ? "" : undefined} aria-labelledby={hid} aria-busy={loading || undefined}>
      <div className="lkm-shelf__head">
        <H id={hid} className="lkm-shelf__title">{title}</H>
        {onSeeAll && !loading && keys.length > 0 && (
          <button type="button" className="lkm-shelf__all" onClick={onSeeAll}>
            {seeAllLabel}
            <span className="lk-sr-only">: {title}</span>
            <MediaIcon name="chevronRight" size={16} className="lkm-flip" />
          </button>
        )}
      </div>
      {description && <p className="lkm-shelf__desc">{description}</p>}
      {!loading && keys.length === 0 ? (
        <p className="lkm-shelf__empty">{emptyText}</p>
      ) : (
        <div className="lkm-shelf__frame">
          {/* tabIndex -1: Firefox would otherwise add the scroller itself as an extra Tab stop. */}
          <div ref={scRef} className="lkm-shelf__scroll" tabIndex={-1}>
            <ul
              ref={rove.ref}
              className="lkm-shelf__list"
              data-lkm-row=""
              onFocus={(e) => {
                rove.onFocus(e);
                const i = itemIndex(e.target);
                const el = e.target as HTMLElement;
                if (i >= 0 && el.matches(":focus-visible") && el.hasAttribute("data-card")) schedule(el, i, "focus");
                else if (pv?.via === "focus") close();
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  window.clearTimeout(timer.current);
                  setPv((p) => (p?.via === "focus" ? null : p));
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && pv) {
                  close();
                  return;
                }
                if (pv && e.key !== "Enter" && e.key !== " ") close();
                onKeyDownItem?.(e);
                if (!e.defaultPrevented) rove.onKeyDown(e);
              }}
              onPointerOver={(e) => {
                if (e.pointerType !== "mouse" || !fine() || !preview) return;
                const el = (e.target as HTMLElement).closest<HTMLElement>("[data-card]");
                const i = itemIndex(e.target);
                if (!el || i < 0 || (pv && pv.index === i)) return keep();
                schedule(el, i, "hover");
              }}
              onPointerLeave={(e) => e.pointerType === "mouse" && closeSoon()}
            >
              {loading
                ? Array.from({ length: n }, (_, i) => (
                    <li key={i} className="lkm-shelf__item" aria-hidden="true">
                      <span className="lkm-skel" data-variant={variant} />
                    </li>
                  ))
                : keys.map((k, i) => (
                    <li key={k} className="lkm-shelf__item" data-i={i}>
                      {renderItem(i, rove.tabIndex)}
                    </li>
                  ))}
            </ul>
          </div>
          {!loading && (
            <>
              <button type="button" className="lkm-shelf__arrow" data-dir="prev" tabIndex={-1} aria-label={`Scroll ${title} back`} onClick={() => page(-1)}>
                <MediaIcon name="chevronLeft" size={28} className="lkm-flip" />
              </button>
              <button type="button" className="lkm-shelf__arrow" data-dir="next" tabIndex={-1} aria-label={`Scroll ${title} forward`} onClick={() => page(1)}>
                <MediaIcon name="chevronRight" size={28} className="lkm-flip" />
              </button>
            </>
          )}
        </div>
      )}
      {pv && preview && preview(pv.index, pv, keep, close)}
      <Announcer message={announce} />
    </section>
  );
}

/* ================================================================== card button */

/** Selection info passed with `onSelect`: the morph id to give `TitleDetail`, and where it came from. */
export interface SelectInfo {
  /** Motion `layoutId` of the card's art (undefined under Reduce Motion). Pass it to `TitleDetail`. */
  layoutId?: string;
  /** Index in the row. */
  index: number;
}

interface CardBtnProps {
  t: BrowseTitle;
  variant: CardVariant;
  tabIndex: number;
  layoutId?: string;
  eager?: boolean;
  name: string;
  onClick: () => void;
  children?: ReactNode;
}

function CardButton({ t, variant, tabIndex, layoutId, eager, name, onClick, children }: CardBtnProps) {
  return (
    <button type="button" className="lkm-card" data-variant={variant} data-rove={t.id} data-card="" tabIndex={tabIndex} onClick={onClick}>
      <motion.span className="lkm-card__art" layoutId={layoutId}>
        <CardArt title={t} variant={variant} eager={eager} />
        {t.label && <span className="lkm-card__label" aria-hidden="true">{t.label}</span>}
      </motion.span>
      {children}
      <span className="lk-sr-only">{name}</span>
    </button>
  );
}

/* ================================================================== ContentRow */

/** Props for `ContentRow`. */
export interface ContentRowProps {
  /** Row heading ("Trending now"). Also the row's accessible name. */
  title: string;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3;
  /** The titles. */
  items: BrowseTitle[];
  /** Card shape. Default "poster". */
  variant?: CardVariant;
  /** Show skeleton cards (same size, so nothing shifts when the data arrives). */
  loading?: boolean;
  /** Number of skeleton cards. Default 8. */
  skeletonCount?: number;
  /** Opens the title (Enter, click or the preview's More info). */
  onSelect?: (title: BrowseTitle, info: SelectInfo) => void;
  /** Play from the preview card. Omit to hide the Play action. */
  onPlay?: (title: BrowseTitle) => void;
  /** Ids in My List (for the preview's + / ✓). */
  myList?: string[];
  /** Called with the new My List ids and the title that changed. Omit to hide the action. */
  onMyListChange?: (next: string[], changed: BrowseTitle) => void;
  /** "See all" action. Omit to hide the link. */
  onSeeAll?: () => void;
  /** Text of the "See all" link. Default "See all". */
  seeAllLabel?: string;
  /** Hover / keyboard-focus preview card (fine pointers only for hover). Default true. */
  preview?: boolean;
  /** Delay before the preview opens, in ms. Default 600. */
  previewDelay?: number;
  /** Shown when `items` is empty. Default "Nothing here yet.". */
  emptyText?: ReactNode;
  /** Load the first few cards eagerly (the first row on screen). */
  eager?: boolean;
  /** Prefix for the cards' motion `layoutId`s (unique per row). Default: a generated id. */
  morphId?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A titled horizontal row of title cards. One Tab stop; ←/→ (mirrored in RTL), Home and End move
 * inside; ↑/↓ jump to the neighbouring rows; Enter opens. Snap scrolling, arrows on hover with a
 * fine pointer, lazy art, skeletons, and a preview card on hover (or, calmly, on keyboard focus).
 */
export function ContentRow({ title, headingLevel, items, variant = "poster", loading, skeletonCount, onSelect, onPlay, myList, onMyListChange, onSeeAll, seeAllLabel, preview = true, previewDelay, emptyText, eager, morphId, className }: ContentRowProps) {
  const reduced = useReducedMotion();
  const auto = useId();
  const prefix = morphId ?? `lkm-row${auto}`;
  const keys = items.map((t) => t.id);
  const [msg, say] = useAnnouncer();
  const lid = (t: BrowseTitle) => (reduced ? undefined : `${prefix}-${t.id}`);
  const select = (i: number) => onSelect?.(items[i]!, { layoutId: lid(items[i]!), index: i });
  return (
    <RowFrame
      title={title}
      headingLevel={headingLevel}
      keys={keys}
      variant={variant}
      loading={loading}
      skeletonCount={skeletonCount}
      onSeeAll={onSeeAll}
      seeAllLabel={seeAllLabel}
      emptyText={emptyText}
      className={className}
      previewDelay={previewDelay}
      announce={msg}
      renderItem={(i, tab) => {
        const t = items[i]!;
        return <CardButton t={t} variant={variant} tabIndex={tab(t.id)} layoutId={lid(t)} eager={eager && i < 6} name={titleSpoken(t)} onClick={() => select(i)} />;
      }}
      preview={
        preview
          ? (i, st, keep, close) => {
              const t = items[i];
              if (!t) return null;
              const inList = !!myList?.includes(t.id);
              return (
                <PreviewCard
                  key={t.id}
                  t={t}
                  st={st}
                  myList={inList}
                  onPlay={onPlay ? () => onPlay(t) : undefined}
                  onMyList={
                    onMyListChange
                      ? (on) => {
                          onMyListChange(on ? [...(myList ?? []), t.id] : (myList ?? []).filter((x) => x !== t.id), t);
                          say(on ? `Added ${t.title} to My List` : `Removed ${t.title} from My List`);
                        }
                      : undefined
                  }
                  onInfo={() => {
                    close();
                    select(i);
                  }}
                  onEnter={keep}
                  onLeave={close}
                />
              );
            }
          : undefined
      }
    />
  );
}

/* ================================================================== Top10Row */

/** Props for `Top10Row`. */
export interface Top10RowProps {
  /** Heading ("Top 10 shows today"). */
  title: string;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3;
  /** Up to 10 titles in rank order. */
  items: BrowseTitle[];
  /** Opens a title. */
  onSelect?: (title: BrowseTitle, info: SelectInfo) => void;
  /** Skeleton state. */
  loading?: boolean;
  /** Prefix for the motion `layoutId`s. */
  morphId?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Ranked posters with large outlined numerals beside them (an original treatment: a hairline
 * outline numeral with a soft inner gradient, set behind the poster's inline-start edge).
 * Each card's name starts with its rank ("Number 3 of 10: …").
 */
export function Top10Row({ title, headingLevel, items, onSelect, loading, morphId, className }: Top10RowProps) {
  const reduced = useReducedMotion();
  const auto = useId();
  const prefix = morphId ?? `lkm-top${auto}`;
  const list = items.slice(0, 10);
  const lid = (t: BrowseTitle) => (reduced ? undefined : `${prefix}-${t.id}`);
  return (
    <RowFrame
      title={title}
      headingLevel={headingLevel}
      keys={list.map((t) => t.id)}
      variant="top10"
      loading={loading}
      skeletonCount={6}
      className={className}
      renderItem={(i, tab) => {
        const t = list[i]!;
        return (
          <CardButton t={t} variant="poster" tabIndex={tab(t.id)} layoutId={lid(t)} name={`Number ${i + 1} of ${list.length}: ${titleSpoken(t)}`} onClick={() => onSelect?.(t, { layoutId: lid(t), index: i })}>
            <svg className="lkm-top__n" viewBox="0 0 120 160" aria-hidden="true" focusable="false" data-wide={i === 9 || undefined}>
              <text x="60" y="148">{i + 1}</text>
            </svg>
          </CardButton>
        );
      }}
    />
  );
}

/* ================================================================== ContinueWatchingRow */

/** One item in Continue watching. */
export interface ContinueItem {
  /** The title. */
  title: BrowseTitle;
  /** Progress, 0–1. */
  progress: number;
  /** Season number (shows). */
  season?: number;
  /** Episode number (shows). */
  episode?: number;
  /** Episode title (read, not shown). */
  episodeTitle?: string;
  /** Minutes left. Default: from the runtime and the progress. */
  minutesLeft?: number;
}

/** "S2 · E4 · 12 min left" and its spoken form. */
export function continueText(it: ContinueItem): { text: string; spoken: string } {
  const p = Math.max(0, Math.min(1, it.progress));
  const ep = it.season != null && it.episode != null ? `S${it.season} · E${it.episode}` : "";
  const epSpoken = it.season != null && it.episode != null ? `Season ${it.season}, episode ${it.episode}${it.episodeTitle ? `, ${it.episodeTitle}` : ""}` : "";
  const left = it.minutesLeft ?? (it.title.runtime ? Math.round(it.title.runtime * (1 - p)) : undefined);
  let state: string;
  let stateSpoken: string;
  if (p >= 0.98) {
    state = "Finished";
    stateSpoken = "finished";
  } else if (p <= 0.005) {
    state = "Not started";
    stateSpoken = "not started";
  } else if (left != null) {
    state = left < 1 ? "Under 1 min left" : `${left} min left`;
    stateSpoken = left < 1 ? "less than a minute left" : `${runtimeSpoken(left)} left`;
  } else {
    state = `${Math.round(p * 100)}% watched`;
    stateSpoken = state;
  }
  return { text: [ep, state].filter(Boolean).join(" · "), spoken: [epSpoken, stateSpoken, `${Math.round(p * 100)}% watched`].filter(Boolean).join(", ") };
}

/** Props for `ContinueWatchingRow`. */
export interface ContinueWatchingRowProps {
  /** Heading. Default "Continue watching". */
  title?: string;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3;
  /** Items in order (most recent first). */
  items: ContinueItem[];
  /** Resume (card press). */
  onResume?: (item: ContinueItem) => void;
  /** ⋯ → Remove from row. The parent removes it; focus moves to the neighbouring card. */
  onRemove?: (item: ContinueItem) => void;
  /** ⋯ → Mark as watched. */
  onMarkWatched?: (item: ContinueItem) => void;
  /** ⋯ → Episodes & info. */
  onInfo?: (item: ContinueItem) => void;
  /** Skeleton state. */
  loading?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Landscape cards with a progress bar, "S2 · E4 · 12 min left", resume on press and a ⋯ menu
 * (Remove from row, Mark as watched, Episodes & info). The ⋯ buttons are part of the row's
 * arrow-key order (card, its ⋯, next card…), so the row stays one Tab stop.
 */
export function ContinueWatchingRow({ title = "Continue watching", headingLevel, items, onResume, onRemove, onMarkWatched, onInfo, loading, className }: ContinueWatchingRowProps) {
  const [msg, say] = useAnnouncer();
  const pending = useRef<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const roveKeys = items.flatMap((it) => [it.title.id, `${it.title.id}::more`]);
  useEffect(() => {
    const k = pending.current;
    if (!k) return;
    pending.current = null;
    const t = window.setTimeout(() => {
      const el = listRef.current?.querySelector<HTMLElement>(`[data-rove="${CSS.escape(k)}"]`);
      el?.focus({ preventScroll: false });
    }, 60);
    return () => window.clearTimeout(t);
  }, [items]);
  const remove = (i: number) => {
    const it = items[i]!;
    const neighbour = items[i + 1] ?? items[i - 1];
    pending.current = neighbour ? neighbour.title.id : null;
    onRemove?.(it);
    say(`Removed ${it.title.title} from ${title}`);
  };
  return (
    <div ref={listRef} className="lkm-cw" style={{ display: "contents" }}>
      <RowFrame
        title={title}
        headingLevel={headingLevel}
        keys={items.map((it) => it.title.id)}
        roveKeys={roveKeys}
        variant="landscape"
        loading={loading}
        skeletonCount={5}
        className={cx("lkm-shelf--cw", className)}
        emptyText="Titles you start watching show up here."
        announce={msg}
        onKeyDownItem={(e) => {
          if ((e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) && (e.target as HTMLElement).dataset.card != null) {
            e.preventDefault();
            // Radix opens its trigger on pointerdown or Enter, not on click(): focus it and send Enter.
            const more = (e.target as HTMLElement).parentElement?.querySelector<HTMLElement>(".lkm-cw__more");
            more?.focus();
            more?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
          }
        }}
        renderItem={(i, tab) => {
          const it = items[i]!;
          const t = it.title;
          const p = Math.max(0, Math.min(1, it.progress));
          const { text, spoken } = continueText(it);
          return (
            <>
              <button type="button" className="lkm-card" data-variant="landscape" data-rove={t.id} data-card="" tabIndex={tab(t.id)} onClick={() => onResume?.(it)}>
                <span className="lkm-card__art">
                  <CardArt title={plainArt(t)} variant="landscape" />
                  <span className="lkm-cw__play" aria-hidden="true">
                    <span><MediaIcon name="play" size={22} /></span>
                  </span>
                  <span className="lkm-cw__bar" aria-hidden="true" style={{ "--p": p } as CSSProperties} data-done={p >= 0.98 || undefined} />
                </span>
                <span className="lkm-cw__meta" aria-hidden="true">
                  <span className="lkm-cw__t">{t.title}</span>
                  <span className="lkm-cw__s">{text}</span>
                </span>
                <span className="lk-sr-only">{`Resume ${t.title}. ${spoken}`}</span>
              </button>
              <DropdownMenu
                align="end"
                items={[
                  { label: "Episodes & info", icon: <MediaIcon name="info" size={18} />, onSelect: () => onInfo?.(it) },
                  { label: "Mark as watched", icon: <MediaIcon name="check" size={18} />, onSelect: () => (onMarkWatched?.(it), say(`Marked ${t.title} as watched`)) },
                  { type: "separator" },
                  { label: "Remove from row", icon: <MediaIcon name="close" size={18} />, destructive: true, onSelect: () => remove(i) },
                ]}
              >
                <button type="button" className="lkm-cw__more" data-rove={`${t.id}::more`} tabIndex={tab(`${t.id}::more`)} aria-label={`More for ${t.title}`}>
                  <MediaIcon name="more" size={20} />
                </button>
              </DropdownMenu>
            </>
          );
        }}
      />
    </div>
  );
}

/* ================================================================== ComingSoonRow */

/** Props for `ComingSoonRow`. */
export interface ComingSoonRowProps {
  /** Heading. Default "Coming soon". */
  title?: string;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3;
  /** Upcoming titles with `releaseDate`. */
  items: BrowseTitle[];
  /** Ids with a reminder set. */
  reminders?: string[];
  /** Called with the new reminder ids and the title that changed. */
  onRemindersChange?: (next: string[], changed: BrowseTitle) => void;
  /** Opens a title. */
  onSelect?: (title: BrowseTitle, info: SelectInfo) => void;
  /** Locale for dates. Default "en-IN". */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Upcoming titles with a date chip and a Remind me bell each (in the row's arrow-key order). */
export function ComingSoonRow({ title = "Coming soon", headingLevel, items, reminders = [], onRemindersChange, onSelect, locale = "en-IN", className }: ComingSoonRowProps) {
  const [msg, say] = useAnnouncer();
  return (
    <RowFrame
      title={title}
      headingLevel={headingLevel}
      keys={items.map((t) => t.id)}
      roveKeys={items.flatMap((t) => [t.id, `${t.id}::bell`])}
      variant="landscape"
      className={cx("lkm-shelf--soon", className)}
      emptyText="Nothing announced yet."
      announce={msg}
      renderItem={(i, tab) => {
        const t = items[i]!;
        const on = reminders.includes(t.id);
        const date = shortDate(t.releaseDate, locale);
        return (
          <>
            <button type="button" className="lkm-card" data-variant="landscape" data-rove={t.id} data-card="" tabIndex={tab(t.id)} onClick={() => onSelect?.(t, { index: i })}>
              <span className="lkm-card__art">
                <CardArt title={plainArt(t)} variant="landscape" />
                {date && <span className="lkm-soon__date" aria-hidden="true">{date}</span>}
              </span>
              <span className="lkm-cw__meta" aria-hidden="true">
                <span className="lkm-cw__t">{t.title}</span>
                <span className="lkm-cw__s">{(t.genres ?? []).slice(0, 2).join(" · ")}</span>
              </span>
              <span className="lk-sr-only">{`${titleSpoken(t)}. Coming ${longDate(t.releaseDate, locale)}`}</span>
            </button>
            <RemindMeButton
              variant="icon"
              className="lkm-soon__bell"
              pressed={on}
              titleName={t.title}
              announce={false}
              tabIndex={tab(`${t.id}::bell`)}
              data-rove={`${t.id}::bell`}
              onPressedChange={(next) => {
                onRemindersChange?.(next ? [...reminders, t.id] : reminders.filter((x) => x !== t.id), t);
                say(next ? `We’ll remind you on ${longDate(t.releaseDate, locale)} when ${t.title} arrives` : `Reminder for ${t.title} removed`);
              }}
            />
          </>
        );
      }}
    />
  );
}
