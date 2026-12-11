/**
 * GameLibrary: a dense desktop game library (Steam-like). Grid (cover art) and list views, sort,
 * filters (installed, favourites, platforms, collection), search, a “Recent games” shelf, and per
 * game: hours played, last played, install state with size and a Play / Install / Update button.
 * Only the rows on screen are rendered, so 500+ games scroll without jank.
 */
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { ContextMenu, cx, DropdownMenu, EmptyState, NativeSelect, SegmentedControl, useControllableState, useIsoLayoutEffect, useNow, type MenuEntry } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, placeholderColor, useAnnouncer, useRove } from "../browse/shared";
import { collectionGames, filterGames, gameSpoken, hoursText, installText, isInstalled, lastPlayedText, primaryAction, sortGames, type GameAction, type LibraryCollection, type LibraryFilter, type LibraryGame, type LibrarySort } from "./model";

/** Props for `GameLibrary`. */
export interface GameLibraryProps {
  /** Every game in the library. */
  games: LibraryGame[];
  /** Collections (hand-picked and dynamic). */
  collections?: LibraryCollection[];
  /** Called with the new collections after “Add to / Remove from collection” in a game's menu. */
  onCollectionsChange?: (next: LibraryCollection[]) => void;
  /** "grid" (cover art) or "list" (controlled). */
  view?: "grid" | "list";
  /** Initial view when uncontrolled. Default "grid". */
  defaultView?: "grid" | "list";
  /** Called with the new view. */
  onViewChange?: (view: "grid" | "list") => void;
  /** Sort order (controlled). */
  sort?: LibrarySort;
  /** Initial sort when uncontrolled. Default "recent". */
  defaultSort?: LibrarySort;
  /** Called with the new sort. */
  onSortChange?: (sort: LibrarySort) => void;
  /** Filters (controlled). */
  filter?: LibraryFilter;
  /** Initial filters when uncontrolled. */
  defaultFilter?: LibraryFilter;
  /** Called with the new filters. */
  onFilterChange?: (filter: LibraryFilter) => void;
  /** Search text (controlled). */
  query?: string;
  /** Initial search text when uncontrolled. */
  defaultQuery?: string;
  /** Called with the new search text. */
  onQueryChange?: (q: string) => void;
  /** Platform chips. Default: every platform in `games`. */
  platforms?: string[];
  /** Opens a game (card press, Enter). */
  onSelect?: (game: LibraryGame) => void;
  /** Play / Install / Update / Pause / Resume from a card, row or menu. */
  onAction?: (game: LibraryGame, action: GameAction) => void;
  /** Favourite toggled from a menu. */
  onFavouriteChange?: (game: LibraryGame, favourite: boolean) => void;
  /** Games in the “Recent games” shelf (0 hides it). Default 6. */
  recentCount?: number;
  /** Clock (ms) for “last played”. Default Date.now() after mount. */
  now?: number;
  /** Locale for numbers, sizes and dates. Default "en-IN". */
  locale?: string;
  /** Content before the library (a `LibraryCollections` sidebar). */
  sidebar?: ReactNode;
  /** Title. Default "Library". */
  heading?: string;
  /** Extra class on the root element. */
  className?: string;
}

const GAP = 16;
const MIN_CARD = 150;
const META = 62;
const LIST_H = 60;
const SORTS: { value: LibrarySort; label: string }[] = [
  { value: "recent", label: "Recently played" },
  { value: "name", label: "Name" },
  { value: "hours", label: "Hours played" },
  { value: "size", label: "Size on disk" },
];

type CardProps = { g: LibraryGame; i: number; view: "grid" | "list"; x?: number; y?: number; w?: number; h?: number; tab: number; now: number | null; locale: string; act: (g: LibraryGame, a: GameAction) => void; select: (g: LibraryGame) => void; menu: (g: LibraryGame) => MenuEntry[]; setsize: number };

const Card = memo(function Card({ g, i, view, x, y, w, h, tab, now, locale, act, select, menu, setsize }: CardProps) {
  const style: CSSProperties | undefined = y != null ? { position: "absolute", top: y, insetInlineStart: x, width: w, height: h } : undefined;
  const p = primaryAction(g);
  const pct = Math.round((g.progress ?? 0) * 100);
  const art = view === "grid" ? g.cover : (g.capsule ?? g.cover);
  const status = g.install ?? "not-installed";
  const busy = status === "downloading" || status === "paused";
  return (
    <li className="lkm-gcard" data-view={view} data-install={status} style={{ ...style, "--lkm-ph": g.accent ?? placeholderColor(g.id), "--p": pct / 100 } as CSSProperties} aria-posinset={i + 1} aria-setsize={setsize}>
      <button type="button" className="lkm-gcard__main" data-index={i} data-col={0} tabIndex={tab === 0 ? 0 : -1} onClick={() => select(g)}>
        <span className="lkm-gcard__art">
          {art ? <img src={art} alt="" loading="lazy" decoding="async" draggable={false} /> : <span className="lkm-gcard__ph">{g.title}</span>}
          {view === "grid" && isInstalled(g) && <span className="lkm-gcard__badge" data-k={status} aria-hidden="true"><MediaIcon name={status === "update" ? "arrowDown" : "check"} size={12} /></span>}
          {busy && <span className="lkm-gcard__prog" aria-hidden="true" />}
          {g.favourite && view === "grid" && <span className="lkm-gcard__fav" aria-hidden="true"><MediaIcon name="heartFill" size={14} /></span>}
        </span>
        <span className="lkm-gcard__meta" aria-hidden="true">
          <span className="lkm-gcard__t">{g.title}</span>
          <span className="lkm-gcard__s">{hoursText(g.hours, locale)} · {lastPlayedText(g.lastPlayed, now, locale)}</span>
          {view === "list" && <span className="lkm-gcard__s lkm-gcard__inst">{installText(g, locale)}</span>}
        </span>
        <span className="lk-sr-only">{gameSpoken(g, now, locale)}</span>
      </button>
      <button type="button" className="lkm-gcard__act" data-kind={p.action} data-index={i} data-col={1} tabIndex={view === "list" && tab === 1 ? 0 : -1} aria-hidden={view === "grid" || undefined} onClick={() => act(g, p.action)} disabled={status === "queued"}>
        {p.action === "play" && <MediaIcon name="play" size={14} />}
        {p.action === "install" && <MediaIcon name="download" size={14} />}
        {p.action === "update" && <MediaIcon name="arrowDown" size={14} />}
        {p.action === "pause" && <MediaIcon name="pause" size={14} />}
        {p.action === "resume" && <MediaIcon name="play" size={14} />}
        <span>{p.label}</span>
        <span className="lk-sr-only"> {g.title}</span>
      </button>
      {view === "list" && (
        <DropdownMenu items={menu(g)} align="end">
          <button type="button" className="lkm-gcard__more" data-index={i} data-col={2} tabIndex={tab === 2 ? 0 : -1} aria-label={`More for ${g.title}`}>
            <MediaIcon name="more" size={18} />
          </button>
        </DropdownMenu>
      )}
    </li>
  );
});

/**
 * The library. Cards are one Tab stop with arrow keys by position (Home/End, Page Up/Down);
 * in the list, ←/→ reach a row's button and ⋯ menu. Right-click or Shift+F10 opens a game's menu
 * (favourite, collections, play). Filter and search results are announced once, after typing stops.
 */
export function GameLibrary({ games, collections = [], onCollectionsChange, view: viewProp, defaultView = "grid", onViewChange, sort: sortProp, defaultSort = "recent", onSortChange, filter: filterProp, defaultFilter = {}, onFilterChange, query: queryProp, defaultQuery = "", onQueryChange, platforms, onSelect, onAction, onFavouriteChange, recentCount = 6, now, locale = "en-IN", sidebar, heading = "Library", className }: GameLibraryProps) {
  const [view, setView] = useControllableState(viewProp, defaultView, onViewChange, "GameLibrary");
  const [sort, setSort] = useControllableState(sortProp, defaultSort, onSortChange, "GameLibrary");
  const [filter, setFilter] = useControllableState(filterProp, defaultFilter, onFilterChange, "GameLibrary");
  const [query, setQuery] = useControllableState(queryProp, defaultQuery, onQueryChange, "GameLibrary");
  const live = useNow(60_000, now == null);
  const t = now ?? live;
  const [msg, say] = useAnnouncer();
  const hid = useId();
  const allPlatforms = useMemo(() => platforms ?? [...new Set(games.flatMap((g) => g.platforms ?? []))], [platforms, games]);
  const list = useMemo(() => sortGames(filterGames(games, filter, query, collections), sort, locale), [games, filter, query, collections, sort, locale]);
  const filtering = !!query.trim() || !!filter.installed || !!filter.favourites || !!filter.platforms?.length || !!filter.collection;
  const recent = useMemo(() => (recentCount ? games.filter((g) => g.lastPlayed != null).sort((a, b) => b.lastPlayed! - a.lastPlayed!).slice(0, recentCount) : []), [games, recentCount]);

  // Announce result counts once the filters settle.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = window.setTimeout(() => say(`${list.length} ${list.length === 1 ? "game" : "games"}`), 500);
    return () => window.clearTimeout(id);
  }, [list.length, filter, query]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- windowing */
  const sc = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const [width, setWidth] = useState(0);
  const [range, setRange] = useState<[number, number]>([0, 8]);
  useIsoLayoutEffect(() => {
    const el = gridRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const m = () => setWidth(el.clientWidth);
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const minCard = width && width < 520 ? 112 : MIN_CARD;
  const cols = view === "grid" ? Math.max(1, Math.floor((width + GAP) / (minCard + GAP))) : 1;
  const cardW = view === "grid" ? (width - GAP * (cols - 1)) / cols : width;
  const meta = width && width < 560 ? 102 : META;
  const rowH = view === "grid" ? Math.round(cardW * 1.5 + meta + GAP) : LIST_H;
  const rows = Math.ceil(list.length / cols);
  const compute = useCallback(() => {
    const s = sc.current;
    const g = gridRef.current;
    if (!s || !g || !rowH) return;
    const top = s.scrollTop - g.offsetTop;
    const a = Math.max(0, Math.floor(top / rowH) - 2);
    const b = Math.max(a, Math.min(rows - 1, Math.ceil((top + s.clientHeight) / rowH) + 2));
    setRange((r) => (r[0] === a && r[1] === b ? r : [a, b]));
  }, [rowH, rows]);
  useEffect(() => {
    const s = sc.current;
    if (!s) return;
    compute();
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        compute();
      });
    };
    s.addEventListener("scroll", on, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(on) : null;
    ro?.observe(s);
    return () => {
      s.removeEventListener("scroll", on);
      ro?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [compute]);

  /* ---------- roving focus over the virtual grid */
  const [active, setActive] = useState(0);
  const [col, setCol] = useState(0);
  const act = Math.max(0, Math.min(active, list.length - 1));
  const colNow = view === "grid" ? 0 : col;
  const want = useRef<{ i: number; c: number } | null>(null);
  useEffect(() => {
    const w = want.current;
    if (!w) return;
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-index="${w.i}"][data-col="${w.c}"]`);
    if (el) {
      el.focus({ preventScroll: true });
      want.current = null;
    }
  });
  const moveTo = (i: number, c = colNow) => {
    const n = Math.max(0, Math.min(list.length - 1, i));
    const s = sc.current;
    const g = gridRef.current;
    if (s && g) {
      const y = g.offsetTop + Math.floor(n / cols) * rowH;
      if (y < s.scrollTop + 8) s.scrollTop = y - 8;
      else if (y + rowH > s.scrollTop + s.clientHeight) s.scrollTop = y + rowH - s.clientHeight + 8;
      compute();
    }
    setActive(n);
    setCol(c);
    want.current = { i: n, c };
  };
  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const tgt = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
    if (!tgt || e.altKey || e.metaKey || e.ctrlKey) return;
    const i = Number(tgt.dataset.index);
    const c = Number(tgt.dataset.col ?? 0);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const page = Math.max(1, Math.floor((sc.current?.clientHeight ?? 600) / rowH)) * cols;
    const fwd = e.key === (rtl ? "ArrowLeft" : "ArrowRight");
    const back = e.key === (rtl ? "ArrowRight" : "ArrowLeft");
    let handled = true;
    if (view === "list" && (fwd || back)) {
      const nc = Math.max(0, Math.min(2, c + (fwd ? 1 : -1)));
      if (nc !== c) moveTo(i, nc);
    } else if (fwd) moveTo(i + 1);
    else if (back) moveTo(i - 1);
    else if (e.key === "ArrowDown") moveTo(i + cols, c);
    else if (e.key === "ArrowUp") moveTo(i - cols, c);
    else if (e.key === "Home") moveTo(0, c);
    else if (e.key === "End") moveTo(list.length - 1, c);
    else if (e.key === "PageDown") moveTo(i + page, c);
    else if (e.key === "PageUp") moveTo(i - page, c);
    else handled = false;
    if (handled) e.preventDefault();
  };

  /* ---------- menus */
  const actRef = useRef(onAction);
  actRef.current = onAction;
  const selRef = useRef(onSelect);
  selRef.current = onSelect;
  const doAct = useCallback((g: LibraryGame, a: GameAction) => actRef.current?.(g, a), []);
  const doSel = useCallback((g: LibraryGame) => selRef.current?.(g), []);
  const menuFor = useCallback(
    (g: LibraryGame): MenuEntry[] => {
      const p = primaryAction(g);
      const manual = collections.filter((c) => !c.rule);
      const toggle = (c: LibraryCollection, on: boolean) => {
        const next = collections.map((x) => (x.id !== c.id ? x : { ...x, gameIds: on ? [...(x.gameIds ?? []), g.id] : (x.gameIds ?? []).filter((id) => id !== g.id) }));
        onCollectionsChange?.(next);
        say(on ? `Added ${g.title} to ${c.name}` : `Removed ${g.title} from ${c.name}`);
      };
      return [
        { label: `${p.label}`, onSelect: () => doAct(g, p.action), disabled: g.install === "queued" },
        { label: "Open details", onSelect: () => doSel(g) },
        { type: "separator" },
        { label: g.favourite ? "Remove from Favourites" : "Add to Favourites", onSelect: () => onFavouriteChange?.(g, !g.favourite) },
        ...(manual.length && onCollectionsChange
          ? [{ type: "submenu" as const, label: "Collections", items: manual.map((c) => ({ type: "checkbox" as const, label: c.name, checked: !!c.gameIds?.includes(g.id), onCheckedChange: (v: boolean) => toggle(c, v) })) }]
          : []),
      ];
    },
    [collections, onCollectionsChange, onFavouriteChange, doAct, doSel, say],
  );
  const [ctxGame, setCtxGame] = useState<LibraryGame | null>(null);

  /* ---------- render */
  const setF = (patch: Partial<LibraryFilter>) => setFilter({ ...filter, ...patch });
  const togglePlatform = (p: string) => {
    const cur = filter.platforms ?? [];
    setF({ platforms: cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p] });
  };
  const measured = width > 0;
  const [a, b] = range;
  const idx: number[] = [];
  if (measured) {
    for (let i = a * cols; i < Math.min(list.length, (b + 1) * cols); i++) idx.push(i);
    if (list.length && !idx.includes(act)) idx.push(act);
  } else for (let i = 0; i < Math.min(list.length, 18); i++) idx.push(i);
  const collName = filter.collection ? collections.find((c) => c.id === filter.collection)?.name : null;

  return (
    <div className={cx("lkm-lib", className)} data-view={view}>
      {sidebar}
      <section className="lkm-lib__main" aria-labelledby={hid}>
        <div className="lkm-lib__bar">
          <h2 id={hid} className="lkm-lib__h">{collName ?? heading}</h2>
          <div className="lkm-lib__search">
            <MediaIcon name="search" size={16} />
            <input type="search" aria-label="Search library" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <NativeSelect aria-label="Sort by" size="sm" value={sort} onValueChange={(v) => setSort(v as LibrarySort)} options={SORTS} className="lkm-lib__sort" />
          <SegmentedControl size="sm" aria-label="View" iconOnly value={view} onValueChange={setView} options={[{ value: "grid", label: "Grid", icon: <MediaIcon name="grid" size={16} /> }, { value: "list", label: "List", icon: <MediaIcon name="list" size={16} /> }]} />
        </div>
        <div className="lkm-lib__chips" role="group" aria-label="Filters">
          <button type="button" className="lkm-chip" aria-pressed={!!filter.installed} onClick={() => setF({ installed: !filter.installed })}>
            <MediaIcon name="check" size={14} /> Installed
          </button>
          <button type="button" className="lkm-chip" aria-pressed={!!filter.favourites} onClick={() => setF({ favourites: !filter.favourites })}>
            <MediaIcon name="heart" size={14} /> Favourites
          </button>
          {allPlatforms.map((p) => (
            <button key={p} type="button" className="lkm-chip" aria-pressed={!!filter.platforms?.includes(p)} onClick={() => togglePlatform(p)}>
              {p}
            </button>
          ))}
          {collections.length > 0 && (
            <NativeSelect aria-label="Collection" size="sm" className="lkm-lib__coll" value={filter.collection ?? ""} onValueChange={(v) => setF({ collection: v || null })} options={[{ value: "", label: "All games" }, ...collections.map((c) => ({ value: c.id, label: `${c.name} (${collectionGames(c, games).length})` }))]} />
          )}
          {filtering && (
            <button type="button" className="lkm-seeall" onClick={() => { setFilter({}); setQuery(""); }}>
              Clear
            </button>
          )}
          <span className="lkm-lib__count" aria-hidden="true">{list.length === games.length ? `${games.length} games` : `${list.length} of ${games.length} games`}</span>
        </div>

        <div ref={sc} className="lkm-lib__scroll">
          {!filtering && recent.length > 0 && <RecentShelf games={recent} now={t} locale={locale} onSelect={onSelect} />}
          {list.length === 0 ? (
            <EmptyState size="md" headingLevel={3} icon={<MediaIcon name="gamepad" size={22} />} title={games.length ? "No games match" : "Your library is empty"} primaryAction={filtering ? <button type="button" className="lkm-btn" data-size="sm" onClick={() => { setFilter({}); setQuery(""); }}>Clear filters</button> : undefined}>
              {games.length ? "Try another name or turn off a filter." : "Games you get from the store show up here."}
            </EmptyState>
          ) : (
            <ContextMenu items={ctxGame ? menuFor(ctxGame) : []}>
              <ul
                ref={gridRef}
                className="lkm-lib__grid"
                data-measured={measured || undefined}
                aria-label={`${collName ?? "All games"}, ${list.length} games, sorted by ${SORTS.find((s) => s.value === sort)?.label.toLowerCase()}`}
                style={measured ? { height: Math.max(0, rows * rowH - (view === "grid" ? GAP : 0)) } : undefined}
                onKeyDown={onKey}
                onFocus={(e) => {
                  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
                  if (el) {
                    setActive(Number(el.dataset.index));
                    setCol(Number(el.dataset.col ?? 0));
                  }
                }}
                onContextMenuCapture={(e) => {
                  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
                  const g = el ? list[Number(el.dataset.index)] : undefined;
                  if (!g) e.stopPropagation();
                  setCtxGame(g ?? null);
                }}
              >
                {idx.map((i) => {
                  const g = list[i]!;
                  const r = Math.floor(i / cols);
                  const c = i % cols;
                  const pos = measured ? { y: r * rowH, x: view === "grid" ? c * (cardW + GAP) : 0, w: cardW, h: view === "grid" ? rowH - GAP : LIST_H } : {};
                  return <Card key={g.id} g={g} i={i} view={view} {...pos} tab={i === act ? colNow : -1} now={t} locale={locale} act={doAct} select={doSel} menu={menuFor} setsize={list.length} />;
                })}
              </ul>
            </ContextMenu>
          )}
        </div>
        <Announcer message={msg} />
      </section>
    </div>
  );
}

function RecentShelf({ games, now, locale, onSelect }: { games: LibraryGame[]; now: number | null; locale: string; onSelect?: (g: LibraryGame) => void }) {
  const rove = useRove<HTMLUListElement>(games.map((g) => g.id));
  const hid = useId();
  return (
    <section className="lkm-recent" aria-labelledby={hid}>
      <h3 id={hid} className="lkm-recent__h">Recent games</h3>
      <ul ref={rove.ref} className="lkm-recent__row" onFocus={rove.onFocus} onKeyDown={rove.onKeyDown} tabIndex={-1}>
        {games.map((g) => (
          <li key={g.id}>
            <button type="button" className="lkm-recent__card" data-rove={g.id} tabIndex={rove.tabIndex(g.id)} onClick={() => onSelect?.(g)} style={{ "--lkm-ph": g.accent ?? placeholderColor(g.id) } as CSSProperties}>
              <span className="lkm-recent__art">{(g.capsule ?? g.cover) && <img src={g.capsule ?? g.cover} alt="" loading="lazy" decoding="async" draggable={false} />}</span>
              <span className="lkm-recent__t" aria-hidden="true">{g.title}</span>
              <span className="lkm-recent__s" aria-hidden="true">{lastPlayedText(g.lastPlayed, now, locale)}</span>
              <span className="lk-sr-only">{gameSpoken(g, now, locale)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
