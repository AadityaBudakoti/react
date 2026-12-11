/**
 * StoreSearch: a store search field with trending searches, suggestions with icons as you type
 * (a combobox), results with screenshots, category and price filters, and a no-results state.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cx, EmptyState, NativeSelect, SegmentedControl, useControllableState } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, useAnnouncer } from "../browse/shared";
import { AppLockup } from "./Lockups";
import { AppIcon, type StoreApp } from "./shared";

/** Price filter. */
export type PriceFilter = "any" | "free" | "paid";

/** Props for `StoreSearch`. */
export interface StoreSearchProps {
  /** Catalogue to search (name, subtitle, developer, category). */
  apps: StoreApp[];
  /** Query text (controlled). */
  value?: string;
  /** Initial query when uncontrolled. */
  defaultValue?: string;
  /** Called with the text as it changes. */
  onValueChange?: (q: string) => void;
  /** Called when a search runs (Enter, a suggestion or a trending term). */
  onSearch?: (q: string) => void;
  /** Trending searches shown while the box is empty. */
  trending?: string[];
  /** Categories for the filter (“All categories” is added). Omit to hide it. */
  categories?: string[];
  /** Category filter (controlled); "" = all. */
  category?: string;
  /** Called with the new category. */
  onCategoryChange?: (c: string) => void;
  /** Price filter (controlled). */
  price?: PriceFilter;
  /** Called with the new price filter. */
  onPriceChange?: (p: PriceFilter) => void;
  /** Trailing action per result (usually a `GetButton`). */
  renderAction?: (app: StoreApp) => ReactNode;
  /** Opens an app. */
  onSelectApp?: (app: StoreApp) => void;
  /** Placeholder. Default "Games, apps and more". */
  placeholder?: string;
  /** ISO currency for spoken prices. */
  currency?: string;
  /** Locale for spoken prices. */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Scores apps against a query: name start > word start > name anywhere > subtitle/developer > category. */
export function searchApps(apps: StoreApp[], q: string): StoreApp[] {
  const n = norm(q.trim());
  if (!n) return [];
  const out: [number, StoreApp][] = [];
  for (const a of apps) {
    const name = norm(a.name);
    let s = 0;
    if (name.startsWith(n)) s = 100;
    else if (name.split(/[\s:-]+/).some((w) => w.startsWith(n))) s = 80;
    else if (name.includes(n)) s = 60;
    else if (norm(`${a.subtitle ?? ""} ${a.developer ?? ""}`).includes(n)) s = 40;
    else if (a.category && norm(a.category).includes(n)) s = 30;
    if (s) out.push([s + Math.min(9, (a.ratingCount ?? 0) / 1e5), a]);
  }
  return out.sort((x, y) => y[0] - x[0]).map(([, a]) => a);
}

/**
 * Search page. The box is a combobox: ↓/↑ move through suggestions (announced as the active
 * option), Enter searches or picks, Esc closes the list then clears. Results announce their count once.
 */
export function StoreSearch({ apps, value, defaultValue = "", onValueChange, onSearch, trending = [], categories, category: catProp, onCategoryChange, price: priceProp, onPriceChange, renderAction, onSelectApp, placeholder = "Games, apps and more", currency, locale, className }: StoreSearchProps) {
  const [q, setQ] = useControllableState(value, defaultValue, onValueChange, "StoreSearch");
  const [cat, setCat] = useControllableState(catProp, "", onCategoryChange, "StoreSearch");
  const [price, setPrice] = useControllableState<PriceFilter>(priceProp, "any", onPriceChange, "StoreSearch");
  const [submitted, setSubmitted] = useState(defaultValue || value || "");
  const [listOpen, setListOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [msg, say] = useAnnouncer();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const suggestions = useMemo(() => (q.trim() ? searchApps(apps, q).slice(0, 6) : []), [apps, q]);
  const results = useMemo(() => searchApps(apps, submitted).filter((a) => (!cat || a.category === cat) && (price === "any" || (price === "free" ? !a.price : !!a.price))), [apps, submitted, cat, price]);
  const showList = listOpen && suggestions.length > 0 && q.trim() !== submitted.trim();

  const run = (term: string) => {
    const t = term.trim();
    setQ(t);
    setSubmitted(t);
    setListOpen(false);
    setActive(-1);
    if (t) onSearch?.(t);
  };
  useEffect(() => {
    if (!submitted.trim()) return;
    say(results.length ? `${results.length} ${results.length === 1 ? "result" : "results"} for ${submitted}` : `No results for ${submitted}`);
  }, [submitted, cat, price]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={cx("lkm-ssearch", className)} role="search">
      <div className="lkm-ssearch__box">
        <MediaIcon name="search" size={18} />
        <input
          ref={input}
          type="search"
          className="lkm-ssearch__in"
          role="combobox"
          aria-label="Search the store"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-activedescendant={showList && active >= 0 ? `${id}-o${active}` : undefined}
          placeholder={placeholder}
          enterKeyHint="search"
          autoComplete="off"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setListOpen(true);
            setActive(-1);
            if (!e.target.value) setSubmitted("");
          }}
          onFocus={() => setListOpen(true)}
          onBlur={() => window.setTimeout(() => setListOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && suggestions.length) {
              e.preventDefault();
              setListOpen(true);
              setActive((a) => (a + 1) % suggestions.length);
            } else if (e.key === "ArrowUp" && suggestions.length) {
              e.preventDefault();
              setActive((a) => (a <= 0 ? suggestions.length - 1 : a - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              const pick = showList && active >= 0 ? suggestions[active] : null;
              run(pick ? pick.name : q);
            } else if (e.key === "Escape") {
              if (showList) {
                e.preventDefault();
                setListOpen(false);
              } else if (q) {
                e.preventDefault();
                setQ("");
                setSubmitted("");
              }
            }
          }}
        />
        {q && (
          <button type="button" className="lkm-ssearch__clear" aria-label="Clear search" onClick={() => (setQ(""), setSubmitted(""), input.current?.focus())}>
            <MediaIcon name="close" size={16} />
          </button>
        )}
        <ul id={`${id}-list`} role="listbox" aria-label="Suggestions" className="lkm-ssearch__list" hidden={!showList}>
          {suggestions.map((a, i) => (
            <li key={a.id} id={`${id}-o${i}`} role="option" aria-selected={i === active} className="lkm-ssearch__opt" onPointerDown={(e) => e.preventDefault()} onClick={() => run(a.name)}>
              <AppIcon app={a} size={28} />
              <span>{a.name}</span>
              {a.category && <span className="lkm-ssearch__oc">{a.category}</span>}
            </li>
          ))}
        </ul>
      </div>

      {!submitted ? (
        trending.length > 0 && (
          <section className="lkm-ssearch__trend" aria-labelledby={`${id}-tr`}>
            <h2 id={`${id}-tr`} className="lkm-sec__h">Trending searches</h2>
            <ul>
              {trending.map((t) => (
                <li key={t}>
                  <button type="button" className="lkm-ssearch__term" onClick={() => run(t)}>
                    <MediaIcon name="search" size={16} />
                    {t}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      ) : (
        <section className="lkm-ssearch__res" aria-labelledby={`${id}-rh`}>
          <div className="lkm-ssearch__filters">
            <h2 id={`${id}-rh`} className="lkm-sec__h">Results <span className="lkm-muted">for “{submitted}”</span></h2>
            <div className="lkm-ssearch__fctl">
              <SegmentedControl size="sm" aria-label="Price" value={price} onValueChange={setPrice} options={[{ value: "any", label: "Any price" }, { value: "free", label: "Free" }, { value: "paid", label: "Paid" }]} />
              {categories?.length ? <NativeSelect size="sm" aria-label="Category" value={cat} onValueChange={setCat} options={[{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c, label: c }))]} /> : null}
            </div>
          </div>
          {results.length === 0 ? (
            <EmptyState preset="no-results" query={submitted} size="md" headingLevel={3}>
              Check the spelling, try a shorter word{cat || price !== "any" ? ", or clear the filters" : ""}.
            </EmptyState>
          ) : (
            <ul className="lkm-ssearch__results">
              {results.map((a) => (
                <li key={a.id} className="lkm-sres">
                  <AppLockup app={a} onSelect={onSelectApp} action={renderAction?.(a)} iconSize={60} currency={currency} locale={locale} />
                  {a.screenshots?.length ? (
                    <div className="lkm-sres__shots" aria-hidden="true" data-kind={a.screenshots[0]!.kind ?? "phone"}>
                      {a.screenshots.slice(0, (a.screenshots[0]!.kind ?? "phone") === "phone" ? 3 : 1).map((s, i) => (
                        <img key={i} src={s.src} alt="" loading="lazy" decoding="async" draggable={false} />
                      ))}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <Announcer message={msg} />
    </div>
  );
}
