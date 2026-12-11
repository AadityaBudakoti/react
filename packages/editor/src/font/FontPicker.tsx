import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Popover, cx } from "@aadi-ui/react";
import { Icons } from "../icons";
import { defaultFonts, fontStack, isFontAvailable } from "./fonts";
import "./font.css";

export interface FontPickerProps {
  /** Current font. null = the selection contains several fonts. */
  value: string | null;
  /** Called with the new value. */
  onValueChange: (family: string) => void;
  /** Font families to list; missing ones are marked. */
  fonts?: string[];
  /** Most recently used first; shown at the top. */
  recent?: string[];
  /** Accessible name, for when there is no visible label. */
  "aria-label"?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Font menu with search. Every name is shown in its own typeface. Fonts not installed
 * on this device are marked, because a document can still use them.
 */
export function FontPicker({ value, onValueChange, fonts = defaultFonts, recent = [], className, ...rest }: FontPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (f: string) => !q || f.toLowerCase().includes(q);
    const rec = recent.filter((f) => match(f)).slice(0, 5);
    const all = Array.from(new Set(fonts)).filter(match).sort((a, b) => a.localeCompare(b));
    return [
      { title: "Recent", items: q ? [] : rec },
      { title: "All Fonts", items: all },
    ].filter((s) => s.items.length);
  }, [fonts, recent, query]);
  const flat = sections.flatMap((s) => s.items.map((f) => ({ section: s.title, family: f })));

  useEffect(() => {
    if (open) {
      setQuery("");
      // Start on the current font, so arrows move from where you are.
      const i = flat.findIndex((f) => f.family === value);
      setActive(i >= 0 ? i : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const pick = (family: string) => {
    onValueChange(family);
    setOpen(false);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const f = flat[active];
      if (f) pick(f.family);
    }
  };

  let index = -1;
  const optionId = (i: number) => `${listId}-${i}`;
  const label = rest["aria-label"] ?? "Font";

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="start"
      label={label}
      className="lk-fontpicker"
      content={
        <div className="lk-fontpicker__panel">
          <div className="lk-fontpicker__search">
            <Icons.search />
            <input
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={flat[active] ? optionId(active) : undefined}
              aria-label="Search fonts"
              placeholder="Search fonts"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKey}
              autoFocus
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div ref={listRef} id={listId} role="listbox" aria-label="Fonts" className="lk-fontpicker__list">
            {flat.length === 0 && <p className="lk-fontpicker__empty">No fonts match “{query}”</p>}
            {sections.map((s) => (
              <div key={s.title} role="group" aria-label={s.title}>
                <div className="lk-fontpicker__heading" aria-hidden="true">{s.title}</div>
                {s.items.map((f) => {
                  index++;
                  const i = index;
                  const available = isFontAvailable(f);
                  return (
                    <div
                      key={`${s.title}-${f}`}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === active}
                      data-index={i}
                      data-active={i === active || undefined}
                      data-current={f === value || undefined}
                      className="lk-fontpicker__option"
                      onPointerMove={() => i !== active && setActive(i)}
                      onClick={() => pick(f)}
                    >
                      <span className="lk-fontpicker__check" aria-hidden="true">{f === value && <Icons.check />}</span>
                      <span className="lk-fontpicker__name" style={{ fontFamily: fontStack(f) }}>{f}</span>
                      {!available && <span className="lk-fontpicker__missing">Not installed</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      }
    >
      <button type="button" className={cx("lk-popup", className)} aria-label={`${label}: ${value ?? "Multiple fonts"}`}>
        <span className="lk-popup__value" style={value ? { fontFamily: fontStack(value) } : undefined}>
          {value ?? <span className="lk-popup__mixed">Multiple</span>}
        </span>
        <Icons.chevronDown className="lk-popup__chev" />
      </button>
    </Popover>
  );
}
