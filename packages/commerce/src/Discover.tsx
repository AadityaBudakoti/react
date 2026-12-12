import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BottomSheet, Button, Checkbox, RangeSlider, Switch, cx, useNow, useReducedMotion } from "@aadi-ui/react";
import { Pressable } from "@aadi-ui/social";
import { useShop, money } from "./money";
import type { Money } from "./money";
import { ShopIcon } from "./icons";
import type { ShopIconName } from "./icons";
import "./discover.css";

/* ================================================================== ETA */

export type EtaState = "normal" | "busy" | "closed";

export interface EtaBadgeProps {
  /** Delivery promise in minutes ("9 min"). */
  minutes?: number;
  /** "normal", "busy" (slower, amber) or "closed". */
  state?: EtaState;
  /** When closed: "Opens 6 AM". */
  closedText?: string;
  /** Badge size. Default "md". */
  size?: "sm" | "md";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * The delivery promise capsule: "⚡ 9 mins", "High demand · 22 mins", "Opens 6 AM".
 * A slow breathing dot shows it's live (the only looping motion; off with reduced
 * motion). Changes are announced politely.
 */
export function EtaBadge({ minutes, state = "normal", closedText = "Closed now", size = "md", className }: EtaBadgeProps) {
  const reduced = useReducedMotion();
  const text = state === "closed" ? closedText : `${minutes ?? "–"} min${minutes === 1 ? "" : "s"}`;
  const spoken = state === "closed" ? closedText : `Delivery in ${minutes} minutes${state === "busy" ? ", high demand" : ""}`;
  return (
    <span className={cx("lkc-eta", className)} data-state={state} data-size={size} data-still={reduced || undefined}>
      <span className="lkc-eta__dot" aria-hidden="true" />
      {state !== "closed" && <ShopIcon name="bolt" size={size === "sm" ? 12 : 14} filled />}
      <span aria-hidden="true">
        {state === "busy" && <span className="lkc-eta__busy">High demand · </span>}
        {text}
      </span>
      <span className="lk-sr-only" role="status">
        {spoken}
      </span>
    </span>
  );
}

export interface DeliveryHeaderProps {
  /** "Home", "Work". */
  addressLabel: string;
  /** One-line address. */
  address: string;
  /** Called when the address line is pressed. */
  onChangeAddress?: () => void;
  /** Props for the ETA badge in the header. */
  eta?: EtaBadgeProps;
  /** Big promise line ("Delivery in 9 minutes"). Defaults from eta. */
  title?: string;
  /** Right side (profile, cart). */
  end?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Location-first header of a quick-commerce app: the promise, where it's going, and a way to change it. */
export function DeliveryHeader({ addressLabel, address, onChangeAddress, eta, title, end, className }: DeliveryHeaderProps) {
  const heading = title ?? (eta?.state === "closed" ? eta.closedText ?? "Closed now" : eta?.minutes != null ? `Delivery in ${eta.minutes} minutes` : "Delivery");
  return (
    <header className={cx("lkc-dhead", className)}>
      <div className="lkc-dhead__main">
        <div className="lkc-dhead__top">
          <p className="lkc-dhead__title">{heading}</p>
          {eta && <EtaBadge {...eta} size="sm" />}
        </div>
        <button type="button" className="lkc-dhead__addr" onClick={onChangeAddress} disabled={!onChangeAddress}>
          <ShopIcon name="location" size={15} strokeWidth={2.2} />
          <span className="lkc-dhead__label">{addressLabel}</span>
          <span className="lkc-dhead__text">{address}</span>
          {onChangeAddress && <ShopIcon name="chevronDown" size={14} strokeWidth={2.4} />}
          <span className="lk-sr-only">. Change delivery address</span>
        </button>
      </div>
      {end && <div className="lkc-dhead__end">{end}</div>}
    </header>
  );
}

/* ================================================================== search */

export interface SearchSuggestion {
  id: string;
  label: string;
  kind?: "recent" | "trending" | "product" | "category";
  image?: string;
  /** Secondary text ("in Dairy & Bread"). */
  detail?: string;
}

export interface ShopSearchProps {
  /** Query text (controlled). */
  value: string;
  /** Called with the new query on every keystroke. */
  onValueChange?: (v: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: string) => void;
  /** Called with the query on Enter or the search key. */
  onSubmit: (v: string) => void;
  /** Rotating examples: ["bread", "curd", "eggs"] → Search “bread”. */
  hints?: string[];
  /** Static placeholder when there are no hints. */
  placeholder?: string;
  /** Suggestions under the field (recent, trending, products); arrow keys move through them. */
  suggestions?: SearchSuggestion[];
  /** Called when a suggestion is chosen. */
  onSelectSuggestion?: (s: SearchSuggestion) => void;
  /** Shows a microphone button and is called by it. */
  onVoice?: () => void;
  /** Shows a camera (search by image) button and is called by it. */
  onImage?: () => void;
  /** Shows a barcode button and is called by it. */
  onScan?: () => void;
  /** Accessible name of the field. */
  label?: string;
  /** "glass" over imagery, "fill" on plain surfaces. */
  variant?: "fill" | "glass";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Search capsule with rotating hints ("Search “curd”"), voice / image / barcode
 * buttons, and a suggestions list (a real combobox: ↑↓ to move, Enter to pick, Esc
 * to close). The hint stops rotating while you type or when motion is reduced.
 */
export function ShopSearch({ value, onValueChange, onChange: onChangeDeprecated, onSubmit, hints, placeholder = "Search products", suggestions = [], onSelectSuggestion, onVoice, onImage, onScan, label = "Search products", variant = "fill", className }: ShopSearchProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const reduced = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [focus, setFocus] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [hint, setHint] = useState(0);
  const rotating = !!hints?.length && !value && !focus && !reduced;
  useEffect(() => {
    if (!rotating) return;
    const t = window.setInterval(() => setHint((h) => (h + 1) % hints!.length), 2600);
    return () => window.clearInterval(t);
  }, [rotating, hints]);
  useEffect(() => setActive(-1), [value, suggestions.length]);
  const showList = open && focus && suggestions.length > 0;
  const pick = (s: SearchSuggestion) => {
    onSelectSuggestion?.(s);
    setOpen(false);
  };
  const groups = useMemo(() => {
    const g: Array<{ kind: string; items: Array<SearchSuggestion & { i: number }> }> = [];
    suggestions.forEach((s, i) => {
      const k = s.kind ?? "product";
      const last = g[g.length - 1];
      if (last && last.kind === k) last.items.push({ ...s, i });
      else g.push({ kind: k, items: [{ ...s, i }] });
    });
    return g;
  }, [suggestions]);
  const heading: Record<string, string> = { recent: "Recent searches", trending: "Trending", product: "Products", category: "Categories" };
  return (
    <div className={cx("lkc-search", className)} data-variant={variant} data-open={showList || undefined}>
      <form
        role="search"
        aria-label={label}
        className="lkc-search__field"
        onSubmit={(e) => {
          e.preventDefault();
          if (active >= 0 && suggestions[active]) return pick(suggestions[active]!);
          onSubmit(value);
          setOpen(false);
        }}
      >
        <ShopIcon name="search" size={18} strokeWidth={2.2} className="lks-icon lkc-search__glass" />
        <span className="lkc-search__inputwrap">
          <input
            ref={input}
            type="search"
            role="combobox"
            aria-label={label}
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
            enterKeyHint="search"
            autoComplete="off"
            value={value}
            placeholder={hints?.length ? "" : placeholder}
            onChange={(e) => {
              onChange(e.target.value);
              setOpen(true);
            }}
            onFocus={() => {
              setFocus(true);
              setOpen(true);
            }}
            onBlur={() => setTimeout(() => setFocus(false), 120)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && suggestions.length) {
                e.preventDefault();
                setOpen(true);
                setActive((a) => (a + 1) % suggestions.length);
              } else if (e.key === "ArrowUp" && suggestions.length) {
                e.preventDefault();
                setActive((a) => (a <= 0 ? suggestions.length - 1 : a - 1));
              } else if (e.key === "Escape") {
                if (showList) {
                  e.preventDefault();
                  setOpen(false);
                } else if (value) onChange("");
              }
            }}
          />
          {!value && hints?.length ? (
            <span className="lkc-search__hint" aria-hidden="true">
              Search{" "}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={hint}
                  className="lkc-search__word"
                  initial={reduced ? false : { y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={reduced ? { opacity: 0 } : { y: -14, opacity: 0 }}
                  transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  “{hints[hint % hints.length]}”
                </motion.span>
              </AnimatePresence>
            </span>
          ) : null}
        </span>
        {value && (
          <Pressable
            className="lkc-search__btn"
            aria-label="Clear search"
            onClick={() => {
              onChange("");
              input.current?.focus();
            }}
          >
            <ShopIcon name="close" size={16} strokeWidth={2.4} />
          </Pressable>
        )}
        {!value && (onVoice || onImage || onScan) && (
          <span className="lkc-search__tools">
            {onVoice && (
              <Pressable className="lkc-search__btn" aria-label="Search by voice" onClick={onVoice}>
                <ShopIcon name="mic" size={18} />
              </Pressable>
            )}
            {onImage && (
              <Pressable className="lkc-search__btn" aria-label="Search with a photo" onClick={onImage}>
                <ShopIcon name="camera" size={18} />
              </Pressable>
            )}
            {onScan && (
              <Pressable className="lkc-search__btn" aria-label="Scan a barcode" onClick={onScan}>
                <ShopIcon name="scan" size={18} />
              </Pressable>
            )}
          </span>
        )}
      </form>
      <div id={listId} role="listbox" aria-label="Suggestions" className="lkc-search__list" hidden={!showList}>
        {groups.map((g) => (
          <div key={g.kind + g.items[0]!.i} role="group" aria-label={heading[g.kind]}>
            <p className="lkc-search__group" aria-hidden="true">
              {heading[g.kind]}
            </p>
            {g.items.map((s) => (
              <div
                key={s.id}
                id={`${listId}-${s.i}`}
                role="option"
                aria-selected={active === s.i}
                className="lkc-search__opt"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
                onMouseEnter={() => setActive(s.i)}
              >
                {s.image ? <img src={s.image} alt="" decoding="async" /> : <ShopIcon name={s.kind === "recent" ? "clock" : s.kind === "trending" ? "fire" : "search"} size={16} />}
                <span className="lkc-search__optlabel">
                  {s.label}
                  {s.detail && <span className="lkc-search__optdetail"> {s.detail}</span>}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== categories */

export interface Category {
  id: string;
  label: string;
  image?: string;
  icon?: ShopIconName;
  /** Tile tint (CSS colour). */
  tint?: string;
}

export interface CategoryGridProps {
  /** Categories: id, name, tint and artwork. */
  items: Category[];
  /** Called with the category pressed. */
  onSelect: (c: Category) => void;
  /** Tiles per row on phones. */
  columns?: number;
  /** Accessible name of the grid. Default "Categories". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Photo tiles on soft-tinted glass, label underneath. Every tile is a button. */
export function CategoryGrid({ items, onSelect, columns = 4, label = "Categories", className }: CategoryGridProps) {
  return (
    <ul className={cx("lkc-cats", className)} style={{ ["--cols" as string]: columns }} aria-label={label}>
      {items.map((c) => (
        <li key={c.id}>
          <button type="button" className="lkc-cat" onClick={() => onSelect(c)}>
            <span className="lkc-cat__tile" style={{ ["--tint" as string]: c.tint ?? "var(--lkc-fill)" }} aria-hidden="true">
              {c.image ? <img src={c.image} alt="" loading="lazy" decoding="async" /> : c.icon ? <ShopIcon name={c.icon} size={28} /> : null}
            </span>
            <span className="lkc-cat__label">{c.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ================================================================== filters */

export type FilterSection =
  | { kind: "sort"; id: string; label: string; options: Array<{ id: string; label: string }> }
  | { kind: "range"; id: string; label: string; min: number; max: number; step?: number }
  | { kind: "multi"; id: string; label: string; options: Array<{ id: string; label: string; count?: number }>; searchable?: boolean }
  | { kind: "rating"; id: string; label: string }
  | { kind: "toggle"; id: string; label: string; description?: string };

/** Values by section id: sort → string, range → [min, max] (major units), multi → string[], rating → number, toggle → boolean. */
export type FilterValues = Record<string, string | [number, number] | string[] | number | boolean | undefined>;

function isApplied(s: FilterSection, v: FilterValues[string]): number {
  if (v == null) return 0;
  switch (s.kind) {
    case "sort":
      return 0;
    case "range": {
      const [a, b] = v as [number, number];
      return a > s.min || b < s.max ? 1 : 0;
    }
    case "multi":
      return (v as string[]).length;
    case "rating":
      return (v as number) > 0 ? 1 : 0;
    case "toggle":
      return v ? 1 : 0;
  }
}

/** Number of filters applied (sort excluded), for "Filters (3)". */
export function countFilters(sections: FilterSection[], values: FilterValues): number {
  return sections.reduce((n, s) => n + isApplied(s, values[s.id]), 0);
}

export interface QuickChip {
  id: string;
  label: string;
  active: boolean;
}

export interface FilterBarProps {
  /** Number of applied filters, shown on the Filters chip. */
  applied: number;
  /** Called by the Filters button (open the FilterSheet). */
  onOpenFilters: () => void;
  /** Current sort shown on the Sort button ("Relevance"). */
  sortLabel?: string;
  /** Shows a Sort button and is called by it. */
  onOpenSort?: () => void;
  /** Quick toggle chips ("Under ₹500", "4★ & above"), with their on state. */
  chips?: QuickChip[];
  /** Called with the id of the chip toggled. */
  onToggleChip?: (id: string) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Horizontal chips above results: Filters (n), Sort, and one-tap toggles. */
export function FilterBar({ applied, onOpenFilters, sortLabel, onOpenSort, chips = [], onToggleChip, className }: FilterBarProps) {
  return (
    <div className={cx("lkc-fbar", className)} role="toolbar" aria-label="Filter and sort">
      <button type="button" className="lkc-chip" data-on={applied > 0 || undefined} onClick={onOpenFilters}>
        <ShopIcon name="sliders" size={16} strokeWidth={2} />
        Filters
        {applied > 0 && (
          <span className="lkc-chip__count">
            {applied}
            <span className="lk-sr-only"> applied</span>
          </span>
        )}
      </button>
      {onOpenSort && (
        <button type="button" className="lkc-chip" onClick={onOpenSort}>
          <ShopIcon name="sort" size={16} strokeWidth={2} />
          {sortLabel ?? "Sort"}
          <ShopIcon name="chevronDown" size={14} strokeWidth={2.4} />
        </button>
      )}
      {chips.map((c) => (
        <button key={c.id} type="button" className="lkc-chip" data-on={c.active || undefined} aria-pressed={c.active} onClick={() => onToggleChip?.(c.id)}>
          {c.active && <ShopIcon name="check" size={14} strokeWidth={2.6} />}
          {c.label}
        </button>
      ))}
    </div>
  );
}

export interface FilterSheetProps {
  /** Whether the sheet is shown (controlled). */
  open: boolean;
  /** Called with `false` when the sheet is dismissed. */
  onOpenChange: (o: boolean) => void;
  /** The filter sections, shown as tabs down the side. */
  sections: FilterSection[];
  /** Current filter values, keyed by section id (controlled). */
  value?: FilterValues;
  /** Called with the updated values on every change. */
  onValueChange?: (v: FilterValues) => void;
  /**
   * Old name for `value`; still works.
   * @deprecated Use `value`.
   */
  values?: FilterValues;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: FilterValues) => void;
  /** Live result count for the Apply button. */
  resultCount?: number;
  /** Called by the Show results button (the sheet also closes). */
  onApply?: () => void;
  /** Section to open on (e.g. the sort section from a Sort chip). */
  initialSection?: string;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Sheet title. Default "Filters". */
  title?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Two-pane filter sheet (sections on the left with applied dots, options on the
 * right), like the big Indian shopping apps, with "Clear all" and a live
 * "Show 128 results". Changes apply as you go; the button just closes.
 */
const EMPTY_FILTERS: FilterValues = {};

export function FilterSheet({ open, onOpenChange, sections, value, onValueChange, values: valuesDeprecated, onChange: onChangeDeprecated, resultCount, onApply, initialSection, contained, title = "Filters", className }: FilterSheetProps) {
  const values = value ?? valuesDeprecated ?? EMPTY_FILTERS;
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const shop = useShop();
  const [sec, setSec] = useState(initialSection ?? sections[0]?.id);
  const [q, setQ] = useState("");
  const tabsId = useId();
  useEffect(() => {
    if (open) setSec(initialSection ?? sections[0]?.id);
  }, [open, initialSection, sections]);
  useEffect(() => setQ(""), [sec]);
  const current = sections.find((s) => s.id === sec) ?? sections[0];
  const set = (id: string, v: FilterValues[string]) => onChange({ ...values, [id]: v });
  const fmt = (n: number) => shop.format(money(n, shop.currency));
  const total = countFilters(sections, values);
  return (
    <BottomSheet className={className} open={open} onOpenChange={onOpenChange} title={title} detents={[0.86]} contained={contained}>
      <div className="lkc-fsheet">
        <div className="lkc-fsheet__panes">
          <div role="tablist" aria-orientation="vertical" aria-label="Filter sections" className="lkc-fsheet__tabs"
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
              e.preventDefault();
              const i = sections.findIndex((s) => s.id === sec);
              const n = sections[(i + (e.key === "ArrowDown" ? 1 : -1) + sections.length) % sections.length]!;
              setSec(n.id);
              requestAnimationFrame(() => document.getElementById(`${tabsId}-t-${n.id}`)?.focus());
            }}
          >
            {sections.map((s) => {
              const n = isApplied(s, values[s.id]);
              return (
                <button
                  key={s.id}
                  id={`${tabsId}-t-${s.id}`}
                  type="button"
                  role="tab"
                  aria-selected={s.id === current?.id}
                  aria-controls={`${tabsId}-p`}
                  tabIndex={s.id === current?.id ? 0 : -1}
                  className="lkc-fsheet__tab"
                  onClick={() => setSec(s.id)}
                >
                  {s.label}
                  {n > 0 && (
                    <span className="lkc-fsheet__dot">
                      <span className="lk-sr-only">, {n} selected</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div id={`${tabsId}-p`} role="tabpanel" aria-labelledby={current ? `${tabsId}-t-${current.id}` : undefined} className="lkc-fsheet__panel" tabIndex={0}>
            {current?.kind === "sort" && (
              <fieldset className="lkc-fsheet__set">
                <legend className="lk-sr-only">{current.label}</legend>
                {current.options.map((o) => (
                  <label key={o.id} className="lkc-radio">
                    <input type="radio" name={`${tabsId}-${current.id}`} checked={(values[current.id] ?? current.options[0]!.id) === o.id} onChange={() => set(current.id, o.id)} />
                    <span>{o.label}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {current?.kind === "range" && (
              <RangeSlider label={current.label} min={current.min} max={current.max} step={current.step} value={(values[current.id] as [number, number]) ?? [current.min, current.max]} onValueChange={(v) => set(current.id, v)} format={fmt} accent="var(--lkc-accent)" />
            )}
            {current?.kind === "multi" && (
              <div className="lkc-fsheet__set">
                {current.searchable && (
                  <input className="lkc-fsheet__find" type="search" placeholder={`Search ${current.label.toLowerCase()}`} aria-label={`Search ${current.label.toLowerCase()}`} value={q} onChange={(e) => setQ(e.target.value)} />
                )}
                {current.options
                  .filter((o) => !q || o.label.toLowerCase().includes(q.toLowerCase()))
                  .map((o) => {
                    const list = (values[current.id] as string[]) ?? [];
                    return (
                      <Checkbox key={o.id} checked={list.includes(o.id)} onCheckedChange={(c) => set(current.id, c ? [...list, o.id] : list.filter((x) => x !== o.id))}>
                        {o.label}
                        {o.count != null && <span className="lkc-fsheet__count"> ({shop.number(o.count)})</span>}
                      </Checkbox>
                    );
                  })}
              </div>
            )}
            {current?.kind === "rating" && (
              <fieldset className="lkc-fsheet__set">
                <legend className="lk-sr-only">{current.label}</legend>
                {[4, 3, 2].map((r) => (
                  <label key={r} className="lkc-radio">
                    <input type="radio" name={`${tabsId}-${current.id}`} checked={values[current.id] === r} onChange={() => set(current.id, r)} />
                    <span>
                      <span aria-hidden="true" className="lkc-fsheet__star">★</span> {r} & above
                    </span>
                  </label>
                ))}
                <label className="lkc-radio">
                  <input type="radio" name={`${tabsId}-${current.id}`} checked={!values[current.id]} onChange={() => set(current.id, 0)} />
                  <span>Any rating</span>
                </label>
              </fieldset>
            )}
            {current?.kind === "toggle" && (
              <div className="lkc-fsheet__set">
                <Switch checked={!!values[current.id]} onCheckedChange={(c) => set(current.id, c)}>
                  {current.label}
                </Switch>
                {current.description && <p className="lkc-fsheet__desc">{current.description}</p>}
              </div>
            )}
          </div>
        </div>
        <div className="lkc-fsheet__foot">
          <Button
            variant="plain"
            disabled={total === 0}
            onClick={() => {
              const next: FilterValues = {};
              sections.forEach((s) => {
                if (s.kind === "sort") next[s.id] = values[s.id];
              });
              onChange(next);
            }}
          >
            Clear all
          </Button>
          <Button
            variant="filled"
            size="lg"
            className="lkc-fsheet__apply"
            onClick={() => {
              onApply?.();
              onOpenChange(false);
            }}
          >
            {resultCount != null ? `Show ${shop.number(resultCount)} ${resultCount === 1 ? "result" : "results"}` : "Apply"}
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}

/* ================================================================== coupon */

export type CouponState = "available" | "applied" | "ineligible" | "expired";

export interface CouponChipProps {
  /** Coupon code, shown on the ticket. */
  code: string;
  /** "Flat ₹100 off". */
  title: string;
  /** "On orders above ₹999". */
  detail?: string;
  /** "available", "applied", "ineligible" or "expired". */
  state?: CouponState;
  /** For ineligible: "Add ₹220 more to use this". */
  reason?: string;
  /** Saving shown when applied. */
  saving?: Money;
  /** Called by Apply. */
  onApply?: () => void;
  /** Called by Remove on an applied coupon. */
  onRemove?: () => void;
  /** Expiry time (ms); shows "Ends in 2 h" in its last day. */
  expiresAt?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** A ticket with notches and a dashed tear line: code, offer, Apply / Applied · Remove. */
export function CouponChip({ code, title, detail, state = "available", reason, saving, onApply, onRemove, expiresAt, className }: CouponChipProps) {
  const shop = useShop(saving?.currency);
  const now = useNow(60000, expiresAt != null);
  const leftH = expiresAt != null && now != null ? Math.max(0, Math.round((expiresAt - now) / 3600000)) : null;
  return (
    <div className={cx("lkc-coupon", className)} data-state={state}>
      <div className="lkc-coupon__stub" aria-hidden="true">
        <ShopIcon name="percent" size={20} strokeWidth={2.2} />
      </div>
      <div className="lkc-coupon__body">
        <p className="lkc-coupon__title">{title}</p>
        {detail && <p className="lkc-coupon__detail">{detail}</p>}
        <p className="lkc-coupon__code">
          <span className="lk-sr-only">Code </span>
          {code}
          {leftH != null && leftH > 0 && leftH <= 48 && state !== "expired" && <span className="lkc-coupon__exp"> · Expires in {leftH} h</span>}
        </p>
        {state === "applied" && saving && <p className="lkc-coupon__saving">You save {shop.format(saving)}</p>}
        {state === "ineligible" && reason && <p className="lkc-coupon__reason">{reason}</p>}
        {state === "expired" && <p className="lkc-coupon__reason">Expired</p>}
      </div>
      <div className="lkc-coupon__act">
        {state === "applied" ? (
          <>
            <span className="lkc-coupon__applied">
              <ShopIcon name="check" size={14} strokeWidth={2.6} /> Applied
            </span>
            {onRemove && (
              <button type="button" className="lkc-link" onClick={onRemove} aria-label={`Remove coupon ${code}`}>
                Remove
              </button>
            )}
          </>
        ) : (
          <button type="button" className="lkc-coupon__apply" onClick={onApply} disabled={state !== "available"} aria-label={`Apply coupon ${code}`}>
            Apply
          </button>
        )}
      </div>
    </div>
  );
}

/* ================================================================== delivery estimate */

export interface DeliveryCheckResult {
  ok: boolean;
  /** "Get it by Thu, 12 Dec". */
  text: string;
  /** "Free delivery · Cash on delivery available". */
  detail?: string;
}

export interface DeliveryEstimateProps {
  /** Checked code (controlled). */
  code?: string;
  /** Called with the PIN / ZIP / postcode to check. */
  onCheck: (code: string) => void;
  /** Result of the last check (date, COD, returns), or null. */
  result?: DeliveryCheckResult | null;
  /** Shows progress while checking. */
  checking?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * "Deliver to 110001 · Get it by Thu". PIN / ZIP / postcode by market, with the
 * right keyboard, validation and autofill.
 */
export function DeliveryEstimate({ code, onCheck, result, checking, className }: DeliveryEstimateProps) {
  const shop = useShop();
  const t = shop.text;
  const id = useId();
  const [editing, setEditing] = useState(!code);
  const [draft, setDraft] = useState(code ?? "");
  const [err, setErr] = useState("");
  useEffect(() => {
    if (code) {
      setDraft(code);
      setEditing(false);
    }
  }, [code]);
  const numeric = shop.market !== "EU";
  return (
    <div className={cx("lkc-dest", className)}>
      <div className="lkc-dest__head">
        <ShopIcon name="truck" size={18} />
        <span className="lkc-dest__title">Delivery</span>
      </div>
      {editing ? (
        <form
          className="lkc-dest__form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const v = draft.trim();
            if (!t.postalPattern.test(v)) {
              setErr(`Enter a valid ${t.postalLabel}${t.postalHint ? ` (${t.postalHint})` : ""}`);
              return;
            }
            setErr("");
            onCheck(v);
          }}
        >
          <label htmlFor={id} className="lk-sr-only">
            {t.postalLabel}
          </label>
          <input
            id={id}
            className="lkc-dest__input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Enter ${t.postalLabel}`}
            autoComplete="postal-code"
            inputMode={numeric ? "numeric" : "text"}
            aria-invalid={err ? true : undefined}
            aria-describedby={err ? `${id}-e` : undefined}
            maxLength={10}
          />
          <Button type="submit" variant="tinted" size="sm" loading={checking} loadingLabel="Checking">
            Check
          </Button>
          {err && (
            <p id={`${id}-e`} className="lkc-dest__err" role="alert">
              {err}
            </p>
          )}
        </form>
      ) : (
        <div className="lkc-dest__result" aria-live="polite">
          <p className="lkc-dest__to">
            Deliver to <strong>{code}</strong>{" "}
            <button type="button" className="lkc-link" onClick={() => setEditing(true)} aria-label={`Change ${t.postalLabel}`}>
              Change
            </button>
          </p>
          {checking ? (
            <p className="lkc-dest__text">Checking…</p>
          ) : result ? (
            <>
              <p className="lkc-dest__text" data-ok={result.ok || undefined}>
                {result.text}
              </p>
              {result.detail && <p className="lkc-dest__detail">{result.detail}</p>}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
