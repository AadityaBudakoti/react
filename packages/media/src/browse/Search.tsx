/**
 * BrowseSearch: a search field with recent searches, then results as "Top results" (landscape
 * cards) and "Films & shows" (a poster grid). Uses the kit's SearchInput.
 */
import { useEffect, useId, useMemo, useState } from "react";
import { EmptyState, SearchInput, cx, useControllableState, useReducedMotion } from "@lib/react";
import { MediaIcon } from "../icons";
import { CardArt, plainArt, type SelectInfo } from "./Rows";
import { Announcer, lengthText, titleSpoken, useAnnouncer, useRove, type BrowseTitle } from "./shared";

/** Props for `BrowseSearch`. */
export interface BrowseSearchProps {
  /** Query (controlled). */
  value?: string;
  /** Initial query when uncontrolled. */
  defaultValue?: string;
  /** Called with the query as it changes. */
  onValueChange?: (q: string) => void;
  /** Catalogue to search (titles, cast, creators and genres; accents ignored). */
  items?: BrowseTitle[];
  /** Results computed elsewhere (a server). Overrides `items` filtering. */
  results?: BrowseTitle[];
  /** Results are loading (skeletons). */
  loading?: boolean;
  /** Recent searches, newest first. */
  recent?: string[];
  /** Called on Enter with the query (add it to `recent` here). */
  onSearch?: (q: string) => void;
  /** Removes one recent search. */
  onRecentRemove?: (q: string) => void;
  /** Clears recent searches. */
  onRecentClear?: () => void;
  /** Shown under the recent searches when the box is empty ("Popular now"). */
  suggestions?: BrowseTitle[];
  /** Opens a title. */
  onSelect?: (title: BrowseTitle, info: SelectInfo) => void;
  /** How many "Top results". Default 3. */
  topCount?: number;
  /** Placeholder. Default "Films, shows, people, genres". */
  placeholder?: string;
  /** Focus the box on mount. */
  autoFocus?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Scores titles against a query: title start > word start > title anywhere > people > genres. */
export function searchTitles(items: BrowseTitle[], q: string): BrowseTitle[] {
  const n = norm(q.trim());
  if (!n) return [];
  const scored: [number, BrowseTitle][] = [];
  for (const t of items) {
    const title = norm(t.title);
    let s = 0;
    if (title.startsWith(n)) s = 100;
    else if (title.split(/\s+/).some((w) => w.startsWith(n))) s = 80;
    else if (title.includes(n)) s = 60;
    else if ([...(t.cast ?? []), ...(t.creators ?? [])].some((p) => norm(p).includes(n))) s = 40;
    else if ([...(t.genres ?? []), ...(t.moods ?? [])].some((g) => norm(g).includes(n))) s = 20;
    if (s) scored.push([s, t]);
  }
  return scored.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

function Grid({ items, variant, label, onPick, offset = 0 }: { items: BrowseTitle[]; variant: "poster" | "landscape"; label: string; onPick?: (t: BrowseTitle, i: number) => void; offset?: number }) {
  const rove = useRove<HTMLUListElement>(items.map((t) => t.id), { mode: "grid" });
  return (
    <ul ref={rove.ref} className="lkm-tgrid" data-variant={variant} aria-label={label} data-lkm-row="" onFocus={rove.onFocus} onKeyDown={rove.onKeyDown}>
      {items.map((t, i) => (
        <li key={t.id}>
          <button type="button" className="lkm-card" data-variant={variant} data-rove={t.id} tabIndex={rove.tabIndex(t.id)} onClick={() => onPick?.(t, i + offset)}>
            <span className="lkm-card__art">
              <CardArt title={variant === "landscape" ? plainArt(t) : t} variant={variant} />
            </span>
            {variant === "landscape" && (
              <span className="lkm-cw__meta" aria-hidden="true">
                <span className="lkm-cw__t">{t.title}</span>
                <span className="lkm-cw__s">{[t.year, lengthText(t), t.genres?.[0]].filter(Boolean).join(" · ")}</span>
              </span>
            )}
            <span className="lk-sr-only">{titleSpoken(t)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Search page. Empty box: recent searches (each removable, plus Clear) and suggestions. Typing:
 * results update as you type; their count is announced once typing settles (not per key). No
 * results: an empty state with the query. Result grids have one Tab stop each, with arrow keys.
 */
export function BrowseSearch({ value, defaultValue = "", onValueChange, items = [], results, loading, recent = [], onSearch, onRecentRemove, onRecentClear, suggestions, onSelect, topCount = 3, placeholder = "Films, shows, people, genres", autoFocus, className }: BrowseSearchProps) {
  const [q, setQ] = useControllableState(value, defaultValue, onValueChange, "BrowseSearch");
  const reduced = useReducedMotion();
  const found = useMemo(() => results ?? searchTitles(items, q), [results, items, q]);
  const [msg, say] = useAnnouncer();
  const hid = useId();
  const has = q.trim().length > 0;
  useEffect(() => {
    if (!has || loading) return;
    const t = window.setTimeout(() => say(found.length ? `${found.length} ${found.length === 1 ? "result" : "results"}` : `No results for ${q.trim()}`), 700);
    return () => window.clearTimeout(t);
  }, [found.length, has, loading, q, say]);
  const top = found.slice(0, topCount);
  const rest = found.slice(topCount);
  const pick = (t: BrowseTitle, i: number) => onSelect?.(t, { index: i });

  return (
    <section className={cx("lkm-srch", className)} aria-labelledby={hid} data-still={reduced || undefined}>
      <h2 id={hid} className="lk-sr-only">Search</h2>
      <SearchInput
        value={q}
        onValueChange={setQ}
        shortcut={null}
        placeholder={placeholder}
        aria-label="Search films and shows"
        autoFocus={autoFocus}
        onSearch={(s) => s.trim() && onSearch?.(s.trim())}
        className="lkm-srch__in"
      />
      {!has ? (
        <>
          {recent.length > 0 && (
            <div className="lkm-srch__recent">
              <div className="lkm-srch__rh">
                <h3 className="lkm-srch__h">Recent searches</h3>
                {onRecentClear && (
                  <button type="button" className="lkm-link" onClick={onRecentClear}>
                    Clear<span className="lk-sr-only"> recent searches</span>
                  </button>
                )}
              </div>
              <ul className="lkm-srch__rl">
                {recent.map((r) => (
                  <li key={r}>
                    <button type="button" className="lkm-srch__r" onClick={() => setQ(r)}>
                      <MediaIcon name="clock" size={18} />
                      <span>{r}</span>
                    </button>
                    {onRecentRemove && (
                      <button type="button" className="lkm-srch__rx" aria-label={`Remove “${r}” from recent searches`} onClick={() => onRecentRemove(r)}>
                        <MediaIcon name="close" size={16} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {suggestions && suggestions.length > 0 && (
            <div className="lkm-srch__sec">
              <h3 className="lkm-srch__h">Popular now</h3>
              <Grid items={suggestions} variant="landscape" label="Popular now" onPick={pick} />
            </div>
          )}
        </>
      ) : loading ? (
        <div className="lkm-srch__sec" aria-busy="true">
          <h3 className="lkm-srch__h">Top results</h3>
          <div className="lkm-tgrid" data-variant="landscape">
            {Array.from({ length: 3 }, (_, i) => (
              <span key={i} className="lkm-skel" data-variant="landscape" />
            ))}
          </div>
        </div>
      ) : found.length === 0 ? (
        <EmptyState preset="no-results" query={q.trim()} size="md" headingLevel={3}>
          Try a title, a person or a genre, like “thriller”.
        </EmptyState>
      ) : (
        <>
          <div className="lkm-srch__sec">
            <h3 className="lkm-srch__h">Top results</h3>
            <Grid items={top} variant="landscape" label="Top results" onPick={pick} />
          </div>
          {rest.length > 0 && (
            <div className="lkm-srch__sec">
              <h3 className="lkm-srch__h">Films &amp; shows</h3>
              <Grid items={rest} variant="poster" label="Films and shows" onPick={pick} offset={topCount} />
            </div>
          )}
        </>
      )}
      <Announcer message={msg} />
    </section>
  );
}
