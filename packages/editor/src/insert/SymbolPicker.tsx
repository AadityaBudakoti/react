import { useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@aadi-ui/react";
import { Icons } from "../icons";
import { defaultSymbols } from "./symbols";
import type { SymbolCategory, SymbolDef } from "./symbols";
import "./insert.css";

export interface SymbolPickerProps {
  /** Called with the character picked. */
  onPick: (char: string) => void;
  /** Recently used characters, most recent first. Shown as their own row. */
  recent?: string[];
  /** Symbol groups to show. */
  categories?: SymbolCategory[];
  /** Grid columns. Default 8. */
  columns?: number;
  /** Extra class on the root element. */
  className?: string;
}

const codepoint = (c: string) => `U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}`;

/** Special characters: search by name or "U+2014", browse by category, keyboard grid. */
export function SymbolPicker({ onPick, recent = [], categories = defaultSymbols, columns = 8, className }: SymbolPickerProps) {
  const [cat, setCat] = useState(categories[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(0);
  const [hover, setHover] = useState<SymbolDef | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const all = useMemo(() => categories.flatMap((c) => c.symbols), [categories]);
  const byChar = useMemo(() => new Map(all.map((s) => [s.char, s])), [all]);

  const list: SymbolDef[] = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return categories.find((c) => c.id === cat)?.symbols ?? [];
    const cp = /^u\+?([0-9a-f]{2,6})$/i.exec(t);
    if (cp) {
      const n = parseInt(cp[1]!, 16);
      if (n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff)) {
        const ch = String.fromCodePoint(n);
        return [byChar.get(ch) ?? { char: ch, name: codepoint(ch) }];
      }
      return [];
    }
    return all.filter((s) => s.name.includes(t) || s.char === t);
  }, [q, cat, categories, all, byChar]);

  useEffect(() => setFocus(0), [q, cat]);
  useEffect(() => {
    searchRef.current?.focus({ preventScroll: true });
  }, []);

  const recents = recent.slice(0, columns).map((c) => byChar.get(c) ?? { char: c, name: codepoint(c) });
  const shown = hover ?? list[focus] ?? null;

  const moveFocus = (i: number) => {
    const n = Math.max(0, Math.min(list.length - 1, i));
    setFocus(n);
    gridRef.current?.querySelectorAll<HTMLButtonElement>("[data-cell]")[n]?.focus();
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const map: Record<string, number> = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: columns, ArrowUp: -columns };
    if (e.key in map) {
      e.preventDefault();
      if (e.key === "ArrowUp" && focus < columns) searchRef.current?.focus();
      else moveFocus(focus + map[e.key]!);
    } else if (e.key === "Home") {
      e.preventDefault();
      moveFocus(e.ctrlKey ? 0 : focus - (focus % columns));
    } else if (e.key === "End") {
      e.preventDefault();
      moveFocus(e.ctrlKey ? list.length - 1 : focus - (focus % columns) + columns - 1);
    }
  };

  const cell = (s: SymbolDef, i: number, tabbable: boolean, recentRow = false) => (
    <button
      key={`${recentRow ? "r" : "g"}${s.char}${i}`}
      type="button"
      data-cell={recentRow ? undefined : ""}
      className="lk-sym__cell lk-focusable"
      role="gridcell"
      tabIndex={tabbable ? 0 : -1}
      aria-label={s.name}
      onClick={() => onPick(s.char)}
      onFocus={() => !recentRow && setFocus(i)}
      onPointerEnter={() => setHover(s)}
      onPointerLeave={() => setHover(null)}
    >
      {s.char}
    </button>
  );

  return (
    <div className={cx("lk-sym", className)}>
      <div className="lk-find__field lk-sym__search">
        <Icons.search className="lk-find__icon" />
        <input
          ref={searchRef}
          className="lk-find__input"
          type="search"
          value={q}
          placeholder="Search symbols"
          aria-label="Search symbols"
          aria-controls="lk-sym-grid"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && list.length) {
              e.preventDefault();
              moveFocus(0);
            } else if (e.key === "Enter" && list[0] && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onPick(list[0].char);
            }
          }}
        />
      </div>
      {!q && (
        <div className="lk-sym__cats" role="tablist" aria-label="Categories">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === cat}
              tabIndex={c.id === cat ? 0 : -1}
              className="lk-sym__cat lk-focusable"
              onClick={() => setCat(c.id)}
              onKeyDown={(e) => {
                const i = categories.findIndex((x) => x.id === cat);
                const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
                const n = (i + (rtl ? -d : d) + categories.length) % categories.length;
                setCat(categories[n]!.id);
                (e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus();
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
      {!q && recents.length > 0 && (
        <div className="lk-sym__section">
          <div className="lk-sym__label" id="lk-sym-recent">Recently Used</div>
          <div className="lk-sym__grid" role="grid" aria-labelledby="lk-sym-recent" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
            <div role="row" style={{ display: "contents" }}>{recents.map((s, i) => cell(s, i, i === 0, true))}</div>
          </div>
        </div>
      )}
      <div
        id="lk-sym-grid"
        ref={gridRef}
        className="lk-sym__grid lk-sym__grid--main"
        role="grid"
        aria-label={q ? "Results" : categories.find((c) => c.id === cat)?.label}
        style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
        onKeyDown={onGridKey}
      >
        {Array.from({ length: Math.ceil(list.length / columns) }, (_, r) => (
          <div key={r} role="row" style={{ display: "contents" }}>
            {list.slice(r * columns, r * columns + columns).map((s, j) => cell(s, r * columns + j, r * columns + j === focus))}
          </div>
        ))}
      </div>
      {list.length === 0 && <p className="lk-sym__empty">No symbols match “{q}”.</p>}
      <div className="lk-sym__foot" aria-hidden="true">
        {shown ? (
          <>
            <span className="lk-sym__big" aria-hidden="true">{shown.char}</span>
            <span className="lk-sym__name">{shown.name}</span>
            <span className="lk-sym__cp">{codepoint(shown.char)}</span>
          </>
        ) : (
          <span className="lk-sym__name">&nbsp;</span>
        )}
      </div>
    </div>
  );
}
