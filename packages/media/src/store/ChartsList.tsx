/**
 * ChartsList: Top Free / Top Paid / Top Grossing (a segmented control) with a category filter and
 * ranked rows (rank, icon, name, category, action). Long charts show 50 at a time with “Show more”
 * and rows use `content-visibility`, so 100+ rows stay smooth.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cx, NativeSelect, SegmentedControl, useControllableState } from "@aadi-ui/react";
import { Announcer, focusItem, useAnnouncer, useRove } from "../browse/shared";
import { AppLockup } from "./Lockups";
import type { StoreApp } from "./shared";

/** Which chart. */
export type ChartKind = "free" | "paid" | "grossing";

/** Props for `ChartsList`. */
export interface ChartsListProps {
  /** Apps per chart, in rank order. Missing charts are left out of the control. */
  lists: Partial<Record<ChartKind, StoreApp[]>>;
  /** Chart shown (controlled). */
  chart?: ChartKind;
  /** Initial chart when uncontrolled. Default the first one in `lists`. */
  defaultChart?: ChartKind;
  /** Called with the new chart. */
  onChartChange?: (chart: ChartKind) => void;
  /** Categories for the filter (“All categories” is added). Omit to hide the filter. */
  categories?: string[];
  /** Category (controlled); "" = all. */
  category?: string;
  /** Initial category when uncontrolled. Default "" (all). */
  defaultCategory?: string;
  /** Called with the new category ("" = all). */
  onCategoryChange?: (category: string) => void;
  /** Trailing action per row (usually a `GetButton`). */
  renderAction?: (app: StoreApp, rank: number) => ReactNode;
  /** Opens an app. */
  onSelectApp?: (app: StoreApp) => void;
  /** Rows shown at first and added by “Show more”. Default 50. */
  pageSize?: number;
  /** Title. Default "Top Charts". */
  heading?: string;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3;
  /** ISO currency for spoken prices. Default "INR". */
  currency?: string;
  /** Locale for spoken prices. Default "en-IN". */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

const LABEL: Record<ChartKind, string> = { free: "Top Free", paid: "Top Paid", grossing: "Top Grossing" };

/**
 * Ranked charts. Ranks are part of each row's name (“Rank 3: …”); the list is one Tab stop with
 * ↑/↓ between rows and ←/→ to a row's action. Switching chart or category is announced once.
 */
export function ChartsList({ lists, chart: chartProp, defaultChart, onChartChange, categories, category: catProp, defaultCategory = "", onCategoryChange, renderAction, onSelectApp, pageSize = 50, heading = "Top Charts", headingLevel = 2, currency = "INR", locale = "en-IN", className }: ChartsListProps) {
  const kinds = (Object.keys(LABEL) as ChartKind[]).filter((k) => lists[k]);
  const [chart, setChart] = useControllableState(chartProp, defaultChart ?? kinds[0] ?? "free", onChartChange, "ChartsList");
  const [category, setCategory] = useControllableState(catProp, defaultCategory, onCategoryChange, "ChartsList");
  const [shown, setShown] = useState(pageSize);
  const [msg, say] = useAnnouncer();
  const hid = useId();
  const H = `h${headingLevel}` as "h2";
  const items = useMemo(() => (lists[chart] ?? []).filter((a) => !category || a.category === category), [lists, chart, category]);
  const visible = items.slice(0, shown);
  const rove = useRove<HTMLOListElement>(visible.flatMap((a) => (renderAction ? [a.id, `${a.id}~act`] : [a.id])), { mode: "grid" });
  const first = useRef(true);
  useEffect(() => {
    setShown(pageSize);
    if (first.current) {
      first.current = false;
      return;
    }
    say(`${LABEL[chart]}${category ? ` in ${category}` : ""}: ${items.length} ${items.length === 1 ? "app" : "apps"}`);
  }, [chart, category]); // eslint-disable-line react-hooks/exhaustive-deps
  const more = () => {
    const from = shown;
    setShown((n) => n + pageSize);
    say(`Showing ranks ${from + 1} to ${Math.min(items.length, from + pageSize)}`);
    requestAnimationFrame(() => focusItem(rove.ref.current?.querySelector<HTMLElement>(`[data-rove="${CSS.escape(items[from]?.id ?? "")}"]`)));
  };

  return (
    <section className={cx("lkm-charts", className)} aria-labelledby={hid}>
      <div className="lkm-charts__head">
        <H id={hid} className="lkm-sec__h lkm-charts__h">{heading}</H>
        <div className="lkm-charts__ctl">
          {kinds.length > 1 && <SegmentedControl aria-label="Chart" value={chart} onValueChange={setChart} options={kinds.map((k) => ({ value: k, label: LABEL[k] }))} />}
          {categories && categories.length > 0 && (
            <NativeSelect aria-label="Category" size="sm" className="lkm-charts__cat" value={category} onValueChange={setCategory} options={[{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c, label: c }))]} />
          )}
        </div>
      </div>
      {items.length === 0 ? (
        <p className="lkm-muted lkm-charts__empty">No apps in this chart{category ? ` for ${category}` : ""} yet.</p>
      ) : (
        <ol ref={rove.ref} className="lkm-charts__list" aria-label={`${LABEL[chart]}${category ? `, ${category}` : ""}, ${items.length} apps`} onFocus={rove.onFocus} onKeyDown={rove.onKeyDown}>
          {visible.map((a, i) => (
            <li key={a.id} className="lkm-charts__row">
              <AppLockup app={a} rank={i + 1} onSelect={onSelectApp} action={renderAction?.(a, i + 1)} iconSize={56} detail={a.category ?? a.subtitle} rove={{ key: a.id, tabIndex: rove.tabIndex(a.id), actionTabIndex: rove.tabIndex(`${a.id}~act`) }} currency={currency} locale={locale} />
            </li>
          ))}
        </ol>
      )}
      {items.length > shown && (
        <button type="button" className="lkm-btn lkm-charts__more" data-size="sm" onClick={more}>
          Show more<span className="lk-sr-only">: ranks {shown + 1} to {Math.min(items.length, shown + pageSize)} of {items.length}</span>
        </button>
      )}
      <Announcer message={msg} />
    </section>
  );
}
