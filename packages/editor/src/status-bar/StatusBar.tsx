import { useMemo, type ReactNode } from "react";
import { DropdownMenu, Popover, SegmentedControl, cx } from "@aadi-ui/react";
import "./status-bar.css";

export interface DocumentStats {
  words: number;
  characters: number;
  charactersNoSpaces?: number;
  paragraphs?: number;
  pages?: number;
  /** Words in the current selection, if any. */
  selectedWords?: number;
}

export interface StatusBarProps {
  /** Current page, from 1. */
  page?: number;
  /** Number of pages. */
  pageCount?: number;
  /** Word, character and selection counts. */
  stats: DocumentStats;
  /** Zoom in percent. */
  zoom: number;
  /** Called with the new zoom. */
  onZoomChange: (z: number) => void;
  /** Zoom steps for − / + and the menu. */
  zoomPresets?: number[];
  /** Adds Fit width to the zoom menu and is called by it. */
  onFitWidth?: () => void;
  /** Current view value. */
  view?: string;
  /** Views to switch between (Print, Web, Focus…). */
  views?: Array<{ value: string; label: string }>;
  /** Shows the view switch and is called with the view picked. */
  onViewChange?: (v: string) => void;
  /** Free slot, e.g. language or spell-check status. */
  children?: ReactNode;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

const MIN_ZOOM = 10;
const MAX_ZOOM = 500;

/** Bottom bar: page position, word count (click for details), view mode and zoom. */
export function StatusBar({
  page,
  pageCount,
  stats,
  zoom,
  onZoomChange,
  zoomPresets = [50, 75, 100, 125, 150, 200, 300],
  onFitWidth,
  view,
  views,
  onViewChange,
  children,
  locale,
  className,
}: StatusBarProps) {
  const n = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const z = Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)));
  const wordsLabel =
    stats.selectedWords && stats.selectedWords > 0
      ? `${n.format(stats.selectedWords)} of ${n.format(stats.words)} words`
      : `${n.format(stats.words)} ${stats.words === 1 ? "word" : "words"}`;

  const rows: Array<[string, number | undefined]> = [
    ["Words", stats.words],
    ["Characters", stats.characters],
    ["Characters (no spaces)", stats.charactersNoSpaces],
    ["Paragraphs", stats.paragraphs],
    ["Pages", stats.pages ?? pageCount],
  ];

  return (
    <footer className={cx("lk-statusbar", className)}>
      {page !== undefined && pageCount !== undefined && (
        <span className="lk-statusbar__item" aria-live="off">
          Page {n.format(Math.min(page, pageCount))} of {n.format(pageCount)}
        </span>
      )}
      <Popover
        label="Document statistics"
        side="top"
        content={
          <dl className="lk-stats">
            {rows
              .filter(([, v]) => v !== undefined)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{n.format(v!)}</dd>
                </div>
              ))}
          </dl>
        }
      >
        <button type="button" className="lk-statusbar__btn lk-focusable" aria-label={`${wordsLabel}. Show document statistics`}>
          {wordsLabel}
        </button>
      </Popover>
      {children}
      <span className="lk-statusbar__spacer" />
      {views && view && onViewChange && <SegmentedControl size="sm" value={view} onValueChange={onViewChange} options={views} aria-label="View" />}
      <div className="lk-statusbar__zoom" role="group" aria-label="Zoom">
        <button type="button" className="lk-statusbar__btn lk-focusable" aria-label="Zoom out" disabled={z <= MIN_ZOOM} onClick={() => onZoomChange(Math.max(MIN_ZOOM, z - 10))}>
          −
        </button>
        <input
          type="range"
          className="lk-statusbar__slider"
          min={MIN_ZOOM}
          max={300}
          step={5}
          value={Math.min(z, 300)}
          aria-label="Zoom"
          aria-valuetext={`${z} percent`}
          onChange={(e) => onZoomChange(Number(e.target.value))}
        />
        <button type="button" className="lk-statusbar__btn lk-focusable" aria-label="Zoom in" disabled={z >= MAX_ZOOM} onClick={() => onZoomChange(Math.min(MAX_ZOOM, z + 10))}>
          +
        </button>
        <DropdownMenu
          side="top"
          align="end"
          items={[
            ...(onFitWidth ? [{ label: "Fit Width", onSelect: onFitWidth }, { type: "separator" as const }] : []),
            { type: "radio", value: String(z), onValueChange: (v: string) => onZoomChange(Number(v)), options: zoomPresets.map((p) => ({ value: String(p), label: `${p}%` })) },
          ]}
        >
          <button type="button" className="lk-statusbar__btn lk-statusbar__pct lk-focusable" aria-label={`Zoom ${z} percent. Choose zoom level`}>
            {z}%
          </button>
        </DropdownMenu>
      </div>
    </footer>
  );
}
